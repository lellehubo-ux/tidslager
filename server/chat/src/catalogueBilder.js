// Pictures (Bildarkivet): bilder/index.json plus one file per decade with compact rows (docs/types.ts PictureRow:
// [id, title, tid, from, to, type, creator, institution, licence, thumb, objectId, areaMask, full?, alt?, sourceUrl?],
// where type, creator, institution and licence point into the index's lists).
import { yearsOverlap } from './queryText.js';

/** Expands one row to the item shape the rest of the search uses. */
export function rowToItem(row, index) {
  const [id, title, tid, from, to, type, creator, institution, licence] = row;
  const sourceUrl = typeof row[14] === 'string' && row[14] ? row[14] : `${index.sourceBase ?? 'https://stockholmskallan.stockholm.se/post/'}${id}`;
  return {
    id,
    title,
    type: index.types?.[type],
    year: { from, to: to ?? from, label: tid },
    creator: index.creators?.[creator],
    institution: index.institutions?.[institution],
    licence: index.licences?.[licence],
    sourceUrl,
  };
}

/**
 * Picture items for a query: the decades overlapping its years, or every decade when it has words but no years.
 * @param {{get: (path: string) => Promise<any>}} catalogue
 * @param {{words: string[], range: {from: number, to: number} | null}} q
 * @returns {Promise<Array<{item: object, appPath: string}>>}
 */
export async function pictureItems(catalogue, q) {
  const index = await catalogue.optional('bilder/index.json');
  if (!index || !Array.isArray(index.decades)) return [];
  if (!q.range && q.words.length === 0) return [];
  const out = [];
  for (const entry of index.decades) {
    const from = Number(entry.decade);
    if (q.range && !(Number.isFinite(from) && yearsOverlap({ from, to: from + 9 }, q.range))) continue;
    for (const name of entry.files ?? []) {
      const file = await catalogue.optional(`bilder/${name}`);
      for (const row of file?.items ?? []) {
        if (!Array.isArray(row)) continue;
        out.push({ item: rowToItem(row, index), appPath: `/arkivet/bildarkivet/${entry.decade}/${row[0]}` });
      }
    }
  }
  return out;
}
