// Bildarkivet's pure helpers: rows from bilder/*.json to ListItem, chapters, filters and counts.
import type { ListItem, PictureIndex, PictureRow } from '../types';

export const BILDARKIVET_PATH = '/arkivet/bildarkivet';
export const UNKNOWN_DECADE = 'okand';
/** Decades before this year are few and thin (one or two pictures each), so they share one chapter. */
export const EARLY_BEFORE = 1600;
export const EARLY_CHAPTER = 'fore-1600';

export type DecadeEntry = PictureIndex['decades'][number];

export interface Chapter {
  key: string;                 // decade ("1880"), EARLY_CHAPTER or UNKNOWN_DECADE
  entries: DecadeEntry[];      // the decades it holds, oldest first
}

const isEarly = (decade: string): boolean => decade !== UNKNOWN_DECADE && Number(decade) < EARLY_BEFORE;

/** One chapter per decade, oldest first, with every decade before 1600 folded into one. */
export function chaptersOf(index: Pick<PictureIndex, 'decades'>): Chapter[] {
  const chapters: Chapter[] = [];
  for (const entry of index.decades) {
    const key = isEarly(entry.decade) ? EARLY_CHAPTER : entry.decade;
    const last = chapters[chapters.length - 1];
    if (last?.key === key) last.entries.push(entry);
    else chapters.push({ key, entries: [entry] });
  }
  return chapters;
}

/** The decade file a row lives in, as scripts/lib/pictures.mjs decadeOfYear: the route to a picture names it. */
export const decadeOfRow = (row: PictureRow): string =>
  row[3] === null ? UNKNOWN_DECADE : String(Math.floor(row[3] / 10) * 10);

/** The chapter a decade belongs to (the route keeps the decade, the page shows the chapter). */
export const chapterKeyOf = (decade: string): string => (isEarly(decade) ? EARLY_CHAPTER : decade);

/** Pictures in a chapter: all of them, or those in one area, read from the index without loading any rows. */
export function chapterCount(chapter: Chapter, areaBit: number | null): number {
  return chapter.entries.reduce((sum, entry) => sum + (areaBit === null ? entry.count : (entry.areas[areaBit] ?? 0)), 0);
}

/** Position of an area in the rows' bit mask, or null for "Alla" and unknown ids. */
export function areaBitOf(index: Pick<PictureIndex, 'areas'>, area: string | null): number | null {
  if (area === null) return null;
  const bit = index.areas.indexOf(area);
  return bit === -1 ? null : bit;
}

/** Lowercase words of a search text; an empty list means no text filter. */
export const queryWords = (query: string): string[] => query.toLocaleLowerCase('sv').split(/\s+/).filter(Boolean);

/** A row passes when it is in the area (if one is chosen) and its title holds every word of the query. */
export function rowMatches(row: PictureRow, areaBit: number | null, words: string[]): boolean {
  if (areaBit !== null && !(row[11] & (1 << areaBit))) return false;
  if (words.length === 0) return true;
  const title = row[1].toLocaleLowerCase('sv');
  return words.every((word) => title.includes(word));
}

export function filterRows(rows: PictureRow[], areaBit: number | null, words: string[]): PictureRow[] {
  return areaBit === null && words.length === 0 ? rows : rows.filter((row) => rowMatches(row, areaBit, words));
}

/** Search result per chapter key, in the chapters' order; chapters without a hit are left out. */
export function searchChapters(
  chapters: Chapter[], rows: Map<string, PictureRow[]>, areaBit: number | null, words: string[],
): Map<string, PictureRow[]> {
  const found = new Map<string, PictureRow[]>();
  for (const chapter of chapters) {
    const hits = filterRows(chapter.entries.flatMap((entry) => rows.get(entry.decade) ?? []), areaBit, words);
    if (hits.length > 0) found.set(chapter.key, hits);
  }
  return found;
}

/** Every catalogue file of a chapter, first pages and their follow-up pages. */
export const filesOf = (chapter: Chapter): string[] => chapter.entries.flatMap((entry) => entry.files);

function fullKind(url: string): ListItem['fullKind'] {
  if (/\.pdf($|\?)/i.test(url)) return 'pdf';
  if (/\.(jpe?g|png|gif|webp|bmp|tiff?)($|\?)/i.test(url)) return 'image';
  return 'unknown';
}

const expandUrl = (value: string, base: string): string => (/^https?:\/\//.test(value) ? value : `${base}${value}`);

/** A row as the ListItem the item view, Spara and Dela already understand. `full` falls back to the thumb. */
export function toListItem(row: PictureRow, index: PictureIndex): ListItem {
  const [id, title, tid, from, to, type, creator, institution, licence, thumb, objectId, mask, full, alt, source] = row;
  const thumbUrl = expandUrl(thumb, index.thumbBase);
  const fullUrl = full || thumbUrl;
  return {
    id,
    type: index.types[type] as ListItem['type'],
    title,
    year: { from, to, label: tid },
    creator: index.creators[creator] ?? '',
    institution: index.institutions[institution] ?? '',
    objectId,
    licence: index.licences[licence] ?? '',
    thumb: thumbUrl,
    full: fullUrl,
    fullKind: fullKind(fullUrl),
    alt: alt ?? '',
    sourceUrl: source || `${index.sourceBase}${id}`,
    areas: index.areas.filter((_, bit) => mask & (1 << bit)),
    streets: [],
    blocks: [],
  };
}

/** Card thumbnails carry a marker the service worker skips (src/pwa/cacheRules.ts), so scrolling thousands of
 *  pictures never pushes the walk and saved pictures out of the small image cache. The source ignores the query. */
export const GALLERY_MARK = 'galleri=1';
export const cardSrc = (thumb: string): string => `${thumb}${thumb.includes('?') ? '&' : '?'}${GALLERY_MARK}`;

/** Stockholmskällan serves its skblobs pictures in fixed widths through `?preset=pl-<width>` (checked 2026-12-26:
 *  jpg, png and bmp answer; an unknown preset is a 404). A card shows about 190 px, so these replace originals of
 *  several megabytes (6 MB became 52 kB for a 340 px card). Other hosts get no presets. */
export const CARD_PRESETS = [220, 340, 446, 580] as const;
const PRESET_HOST = /^https:\/\/stockholmskallan\.stockholm\.se\/skblobs\//;
export const hasPresets = (thumb: string): boolean => PRESET_HOST.test(thumb);
export const presetSrc = (thumb: string, width: number): string => cardSrc(`${thumb}${thumb.includes('?') ? '&' : '?'}preset=pl-${width}`);
export const cardSrcSet = (thumb: string): string | undefined =>
  hasPresets(thumb) ? CARD_PRESETS.map((width) => `${presetSrc(thumb, width)} ${width}w`).join(', ') : undefined;
