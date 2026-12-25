// Text store: the source's own description (beskrivning) and places for pictures, which the list files leave out
// (ListItem = Omit<Item, 'description'>). Written as public/data/texter/<bucket>.json keyed by post id and fetched
// only when a picture is opened. Bucket = Math.floor(id / TEXT_BUCKET_SIZE); src/texter/textStore.ts uses the same
// number (a test checks that they agree). Maps are left out: kartor/<id>.json already carries their description.
import { PICTURE_TYPES } from './pictures.mjs';

export const TEXT_BUCKET_SIZE = 500;

export const textBucket = (id) => Math.floor(id / TEXT_BUCKET_SIZE);

/** Photos, art and drawings with an image: everything Bildarkivet and the area and street lists show besides maps. */
export function hasText(post) {
  return PICTURE_TYPES.includes(post.typ) && Boolean(post.bild?.trim());
}

/** Other places first, then blocks, trimmed, empty and repeated names dropped (first spelling wins). */
export function placesOf(post) {
  const seen = new Set();
  const places = [];
  for (const raw of [...(post.plats_ovriga ?? []), ...(post.plats_kvarter ?? [])]) {
    const name = typeof raw === 'string' ? raw.trim() : '';
    const key = name.toLocaleLowerCase('sv');
    if (!name || seen.has(key)) continue;
    seen.add(key);
    places.push(name);
  }
  return places;
}

/** { d?, p? } for one post, or null when it has neither. The description is kept verbatim, only trimmed. */
export function toTextEntry(post) {
  const description = typeof post.beskrivning === 'string' ? post.beskrivning.trim() : '';
  const places = placesOf(post);
  if (!description && places.length === 0) return null;
  return { ...(description ? { d: description } : {}), ...(places.length ? { p: places } : {}) };
}

/**
 * @param {Iterable<import('../../docs/types').RawPost>} posts
 * @returns {Map<number, Record<string, { d?: string, p?: string[] }>>} bucket -> { id: entry }, ids ascending
 */
export function buildTexts(posts) {
  const entries = [];
  for (const post of posts) {
    if (!hasText(post)) continue;
    const entry = toTextEntry(post);
    if (entry) entries.push([post.id, entry]);
  }
  entries.sort((a, b) => a[0] - b[0]);
  const buckets = new Map();
  for (const [id, entry] of entries) {
    const bucket = textBucket(id);
    if (!buckets.has(bucket)) buckets.set(bucket, {});
    buckets.get(bucket)[id] = entry;
  }
  return buckets;
}
