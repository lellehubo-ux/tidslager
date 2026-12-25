// Bildarkivet: every picture post (Foto, Bildkonst, Ritning) with an image and a licence, as a compact catalogue.
// One index (dictionaries, decades, counts) plus one file per decade, paged below the size limit. Rows are arrays
// (layout in docs/types.ts, PictureRow) so 26 000 pictures stay a few MB. src/bildarkiv/pictures.ts expands them.
import { AREAS, areasOf } from './areas.mjs';
import { UNKNOWN_DECADE } from './catalogue.mjs';
import { safeUrl } from './item.mjs';
import { parseYear } from './parse-year.mjs';

export const PICTURE_TYPES = ['Foto', 'Bildkonst', 'Ritning'];
export const THUMB_BASE = 'https://stockholmskallan.stockholm.se/skblobs/';
export const SOURCE_BASE = 'https://stockholmskallan.stockholm.se/post/';

/** A picture post the archive can show: right type, an image URL and a licence (hard rule 2). */
export function isPicture(post) {
  return PICTURE_TYPES.includes(post.typ) && Boolean(post.bild?.trim()) && Boolean(post.licens?.trim());
}

/** Strings that repeat (creators, institutions ...) are stored once in the index and referenced by position. */
export class Dictionary {
  constructor() {
    this.values = [];
    this.positions = new Map();
  }

  ref(value) {
    const key = value ?? '';
    if (!this.positions.has(key)) {
      this.positions.set(key, this.values.length);
      this.values.push(key);
    }
    return this.positions.get(key);
  }
}

/** Bit n set = the post matches AREAS[n]. */
export function areaMask(post) {
  const ids = areasOf(post);
  return AREAS.reduce((mask, area, bit) => (ids.includes(area.id) ? mask | (1 << bit) : mask), 0);
}

const shorten = (url, base) => (url.startsWith(base) ? url.slice(base.length) : url);

/**
 * [id, title, tid, from, to, type, creator, institution, licence, thumb, objectId, areaMask, full?, alt?, sourceUrl?]
 * Optional tail: full only when huvudfil is another file than bild (bild is used for the card and the view; for
 * 97 % of photos bild === huvudfil, BESLUT 2026-12-25), alt only when the source has one, sourceUrl only when it is
 * not SOURCE_BASE + id. Trailing empty slots are dropped.
 */
export function toPictureRow(post, dicts) {
  const year = parseYear(post.tid, post.skapad);
  const thumb = safeUrl(post.bild);
  const full = safeUrl(post.huvudfil);
  const row = [
    post.id,
    post.titel,
    post.tid,
    year.from,
    year.to,
    dicts.types.ref(post.typ),
    dicts.creators.ref(post.upphov),
    dicts.institutions.ref(post.institution),
    dicts.licences.ref(post.licens),
    shorten(thumb, THUMB_BASE),
    post.objekt_id ?? '',
    areaMask(post),
    full && full !== thumb ? full : 0,
    post.bild_alt?.trim() ?? '',
    post.url === `${SOURCE_BASE}${post.id}` ? 0 : post.url,
  ];
  while (row.length > 12 && !row[row.length - 1]) row.pop();
  return row;
}

export const decadeOfYear = (from) => (from === null ? UNKNOWN_DECADE : String(Math.floor(from / 10) * 10));

/** Oldest first, unknown years last; ties by id so the order is stable between builds. */
export function byYear(a, b) {
  return (a[3] ?? Infinity) - (b[3] ?? Infinity) || a[0] - b[0];
}

/**
 * @param {Iterable<import('../../docs/types').RawPost>} posts
 * @returns {{ dicts: Record<string, Dictionary>, decades: { decade: string, rows: unknown[][], areas: number[] }[], total: number }}
 */
export function buildPictures(posts) {
  const dicts = { types: new Dictionary(), creators: new Dictionary(), institutions: new Dictionary(), licences: new Dictionary() };
  const rows = [];
  for (const post of posts) if (isPicture(post)) rows.push(toPictureRow(post, dicts));
  rows.sort(byYear);

  const byDecade = new Map();
  for (const row of rows) {
    const key = decadeOfYear(row[3]);
    if (!byDecade.has(key)) byDecade.set(key, []);
    byDecade.get(key).push(row);
  }
  const decades = [...byDecade].map(([decade, members]) => ({
    decade,
    rows: members,
    areas: AREAS.map((_, bit) => members.filter((row) => row[11] & (1 << bit)).length),
  }));
  return { dicts, decades, total: rows.length };
}

/** The index file without the per-decade `files`, which the writer adds. */
export function pictureIndex({ dicts, decades, total }) {
  return {
    total,
    thumbBase: THUMB_BASE,
    sourceBase: SOURCE_BASE,
    areas: AREAS.map((area) => area.id),
    types: dicts.types.values,
    creators: dicts.creators.values,
    institutions: dicts.institutions.values,
    licences: dicts.licences.values,
    decades: decades.map(({ decade, rows, areas }) => ({ decade, count: rows.length, areas })),
  };
}
