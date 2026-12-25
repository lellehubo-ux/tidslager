// Server-side search over the public Tidslager catalogue (the deployed JSON on GitHub Pages), cached in memory.
// Deterministic word and year matching: no model is involved, so the search itself cannot invent anything.
import { pictureItems } from './catalogueBilder.js';
import { parseQuery, scoreText, yearsOverlap, norm } from './queryText.js';

const TTL_MS = 6 * 60 * 60 * 1000;
const MAX_RESULTS = 8;

/** Fetches JSON from the catalogue base URL. Returns null on 404 (optional files). */
export function httpFetcher(baseUrl) {
  return async (path) => {
    const response = await fetch(new URL(path, baseUrl));
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`Catalogue ${path}: HTTP ${response.status}`);
    return response.json();
  };
}

export class Catalogue {
  /** @param {{fetchJson: (path: string) => Promise<any>, areas: string[], now?: () => number}} opts */
  constructor({ fetchJson, areas, now = Date.now }) {
    this.fetchJson = fetchJson;
    this.areas = areas;
    this.now = now;
    this.cache = new Map();
  }

  async get(path) {
    const hit = this.cache.get(path);
    if (hit && this.now() - hit.at < TTL_MS) return hit.data;
    const data = await this.fetchJson(path);
    this.cache.set(path, { data, at: this.now() });
    if (this.cache.size > 300) this.cache.delete(this.cache.keys().next().value);
    return data;
  }

  async optional(path) {
    try {
      return await this.get(path);
    } catch {
      return null;
    }
  }

  /**
   * Searches maps, streets, areas and pictures (Bildarkivet, when its index is deployed) for a free-text query.
   * @returns {Promise<{results: object[], note?: string}>}
   */
  async search(query) {
    const q = parseQuery(query);
    const found = [];
    const maps = (await this.optional('kartor.json')) ?? [];
    const mapIds = new Set(maps.map((m) => m.id));
    for (const m of maps) addIfMatch(found, q, m, `/arkivet/kartboken/${m.id}`);

    const streets = (await this.optional('gator/index.json')) ?? [];
    const named = streets.filter((s) => q.text.includes(norm(s.name))).slice(0, 2);
    for (const street of named) {
      const file = await this.optional(`gator/${street.slug}.json`);
      const rest = q.withoutWords(norm(street.name).split(' '));
      for (const item of file?.items ?? []) {
        const path = mapIds.has(item.id) ? `/arkivet/kartboken/${item.id}` : `/har/bilder-harifran/${street.slug}/${item.id}`;
        addIfMatch(found, rest, item, path, 1);
      }
    }

    for (const area of this.areas) {
      const index = await this.optional(`omraden/${area}/index.json`);
      if (!index || !q.text.includes(norm(index.name)) || !q.range) continue;
      const rest = q.withoutWords(norm(index.name).split(' '));
      for (const decade of index.decades ?? []) {
        if (!yearsOverlap({ from: Number(decade.decade), to: Number(decade.decade) + 9 }, q.range)) continue;
        for (const name of decade.files ?? []) {
          const items = (await this.optional(`omraden/${area}/${name}`)) ?? [];
          for (const item of Array.isArray(items) ? items : items.items ?? []) {
            addIfMatch(found, rest, item, `/da-och-nu/tidslinje/${area}/${decade.decade}/${item.id}`, 1);
          }
        }
      }
    }

    for (const { item, appPath } of await pictureItems(this, q)) addIfMatch(found, q, item, appPath);

    const results = dedupe(found)
      .sort((a, b) => b.score - a.score)
      .slice(0, MAX_RESULTS)
      .map(({ score: _score, ...r }) => r);
    return results.length ? { results } : { results, note: 'Inga träffar i katalogen för den sökningen.' };
  }
}

function addIfMatch(found, q, item, appPath, bonus = 0) {
  if (!item || typeof item.id !== 'number' || typeof item.title !== 'string') return;
  if (q.range && !yearsOverlap(item.year ?? {}, q.range)) return;
  const score = scoreText(q.words, `${item.title} ${item.creator ?? ''} ${item.institution ?? ''} ${item.type ?? ''}`);
  if (q.words.length > 0 && score === 0) return;
  if (q.words.length === 0 && !q.range && bonus === 0) return;
  found.push({ score: score + bonus, ...present(item, appPath) });
}

/** The fields the model may use, and nothing else. */
export function present(item, appPath) {
  return {
    id: item.id,
    type: item.type,
    title: item.title,
    tid: item.year?.label ?? '',
    creator: item.creator ?? 'Okänd',
    institution: item.institution ?? '',
    licence: item.licence ?? '',
    description: typeof item.description === 'string' ? item.description.slice(0, 600) : undefined,
    sourceUrl: item.sourceUrl ?? `https://stockholmskallan.stockholm.se/post/${item.id}`,
    appPath: appPath ?? undefined,
  };
}

function dedupe(found) {
  const best = new Map();
  for (const r of found) if (!best.has(r.id) || best.get(r.id).score < r.score) best.set(r.id, r);
  return [...best.values()];
}
