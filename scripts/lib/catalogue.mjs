// Pure catalogue builder: raw posts in, in-memory catalogue out. build-data.mjs does the file writing.
import { AREAS, looseAreasOf } from './areas.mjs';
import { IMAGE_TYPES, toDetail, toItem, toListItem } from './item.mjs';
import { buildMakers } from './makers.mjs';
import { MIN_STREET_POSTS, streetsOf } from './streets.mjs';

export const UNKNOWN_DECADE = 'okand';

export function decadeOf(item) {
  const from = item.year.from;
  return from === null ? UNKNOWN_DECADE : String(Math.floor(from / 10) * 10);
}

function bySort(a, b) {
  return (a.year.from ?? Infinity) - (b.year.from ?? Infinity) || a.id - b.id;
}

/**
 * @param {import('../../docs/types').RawPost[]} posts
 * @param {{ probe?: Record<string, object> }} [options]
 */
export function buildCatalogue(posts, { probe = {} } = {}) {
  const items = [];
  const nameVotes = new Map(); // slug -> Map(name -> count)
  const streetPosts = new Map(); // slug -> post count (all types)

  for (const post of posts) {
    const item = toItem(post, { probe });
    items.push({ post, item });
    for (const [slug, name] of streetsOf(post)) {
      streetPosts.set(slug, (streetPosts.get(slug) ?? 0) + 1);
      const votes = nameVotes.get(slug) ?? new Map();
      votes.set(name, (votes.get(name) ?? 0) + 1);
      nameVotes.set(slug, votes);
    }
  }

  const indexedSlugs = new Set([...streetPosts].filter(([, n]) => n >= MIN_STREET_POSTS).map(([slug]) => slug));
  // Only streets that get their own file are linked from items.
  for (const entry of items) entry.item.streets = entry.item.streets.filter((slug) => indexedSlugs.has(slug));

  const streetIndex = [...indexedSlugs]
    .map((slug) => {
      const votes = [...nameVotes.get(slug)].sort((a, b) => b[1] - a[1]);
      return { slug, name: votes[0][0], count: streetPosts.get(slug) };
    })
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'sv'));

  const visual = items.filter(({ post }) => post.bild && IMAGE_TYPES.has(post.typ));
  const maps = items.filter(({ post }) => post.typ === 'Karta');

  const areas = AREAS.map((area) => {
    const members = visual.filter(({ item }) => item.areas.includes(area.id)).map(({ item }) => toListItem(item));
    const decades = new Map();
    for (const item of members.sort(bySort)) {
      const key = decadeOf(item);
      decades.set(key, [...(decades.get(key) ?? []), item]);
    }
    return { ...area, total: members.length, decades };
  });

  const streets = streetIndex.map((entry) => ({
    ...entry,
    items: visual.filter(({ item }) => item.streets.includes(entry.slug)).map(({ item }) => toListItem(item)).sort(bySort),
  }));

  return {
    items,
    maps: maps.map(({ post, item }) => ({ list: toListItem(item), detail: toDetail(post, item) })),
    makers: buildMakers(maps.map(({ post }) => ({ id: post.id, upphov: post.upphov }))),
    areas,
    streetIndex,
    streetPosts,
    streets,
    looseExtra: Object.fromEntries(
      AREAS.map((a) => {
        const extra = items.filter(({ post }) => looseAreasOf(post).includes(a.id));
        return [a.id, { all: extra.length, maps: extra.filter(({ post }) => post.typ === 'Karta').length }];
      }),
    ),
    // Maps per area over all five fields, independent of whether they have an image.
    mapsPerArea: Object.fromEntries(AREAS.map((a) => [a.id, maps.filter(({ item }) => item.areas.includes(a.id)).length])),
  };
}
