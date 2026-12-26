import { describe, expect, it } from 'vitest';
import { SOURCE_IMAGE_PATTERN } from '../pwa/cacheRules';
import type { PictureIndex, PictureRow } from '../types';
import type { Chapter } from './pictures';
import { FIRST_CARDS, shownIn } from './galleryMemory';
import {
  CARD_PRESETS, EARLY_CHAPTER, areaBitOf, cardSrc, cardSrcSet, chapterCount, chapterKeyOf, chaptersOf, filterRows, queryWords,
  presetSrc, searchChapters, toListItem,
} from './pictures';

const THUMB_BASE = 'https://stockholmskallan.stockholm.se/skblobs/';

const entry = (decade: string, count: number, areas = [0, 0, 0, 0]) => ({ decade, count, areas, files: [`${decade}.json`] });

const index: PictureIndex = {
  total: 0,
  thumbBase: THUMB_BASE,
  sourceBase: 'https://stockholmskallan.stockholm.se/post/',
  areas: ['gamla-stan', 'sodermalm', 'ostermalm', 'city'],
  types: ['Foto', 'Bildkonst'],
  creators: ['Okänd', 'Lennart af Petersens'],
  institutions: ['Stadsmuseet'],
  licences: ['CC-BY', 'CC-BY-NC-ND'],
  decades: [entry('720', 1), entry('1500', 2, [1, 0, 0, 0]), entry('1880', 10, [3, 1, 0, 0]), entry('1900', 40, [5, 0, 2, 0]), entry('okand', 3)],
};

const row = (id: number, title: string, from: number | null, mask = 0): PictureRow =>
  [id, title, from === null ? '-' : String(from), from, from, 0, 1, 0, 1, '3e/x.jpg', 'Stadsmuseet | C 1', mask];

describe('chapters', () => {
  it('folds every decade before 1600 into one chapter and keeps the rest one per decade', () => {
    expect(chaptersOf(index).map((c) => [c.key, c.entries.length])).toEqual([
      [EARLY_CHAPTER, 2], ['1880', 1], ['1900', 1], ['okand', 1],
    ]);
    expect(chapterKeyOf('1500')).toBe(EARLY_CHAPTER);
    expect(chapterKeyOf('okand')).toBe('okand');
  });

  it('counts a chapter from the index, for all areas or one', () => {
    const [early, , c1900] = chaptersOf(index) as [Chapter, Chapter, Chapter];
    expect(chapterCount(early, null)).toBe(3);
    expect(chapterCount(early, areaBitOf(index, 'gamla-stan'))).toBe(1);
    expect(chapterCount(c1900, areaBitOf(index, 'ostermalm'))).toBe(2);
    expect(areaBitOf(index, null)).toBeNull();
    expect(areaBitOf(index, 'kungsholmen')).toBeNull();
  });
});

describe('filters', () => {
  const rows = [row(1, 'Vy över Slussen', 1900, 0b10), row(2, 'Stortorget i snö', 1900, 0b01), row(3, 'Slussen från Katarinahissen', 1905, 0b10)];

  it('matches every word of the query in the title, case-insensitive, with å, ä and ö', () => {
    expect(queryWords('  SLUSSEN  vy ')).toEqual(['slussen', 'vy']);
    expect(filterRows(rows, null, queryWords('slussen')).map((r) => r[0])).toEqual([1, 3]);
    expect(filterRows(rows, null, queryWords('Slussen vy')).map((r) => r[0])).toEqual([1]);
    expect(filterRows(rows, null, queryWords('SNÖ')).map((r) => r[0])).toEqual([2]);
  });

  it('combines the area with the text and returns the same list when nothing is chosen', () => {
    expect(filterRows(rows, 0, [])).toEqual([rows[1]]);
    expect(filterRows(rows, 1, queryWords('katarina')).map((r) => r[0])).toEqual([3]);
    expect(filterRows(rows, null, [])).toBe(rows);
  });

  it('gives search hits per chapter and leaves out chapters without hits', () => {
    const found = searchChapters(chaptersOf(index), new Map([['1900', rows]]), null, queryWords('slussen'));
    expect([...found.keys()]).toEqual(['1900']);
    expect(found.get('1900')?.length).toBe(2);
  });
});

describe('toListItem', () => {
  it('expands a row into the item the shared item view shows, with the full credit', () => {
    const item = toListItem([42, 'Hötorget', '14 oktober 1963', 1963, 1963, 0, 1, 0, 1, 'ab/cd.jpg', 'Stadsmuseet | F 1', 0b1000], index);
    expect(item).toMatchObject({
      id: 42, type: 'Foto', title: 'Hötorget', year: { from: 1963, to: 1963, label: '14 oktober 1963' },
      creator: 'Lennart af Petersens', institution: 'Stadsmuseet', licence: 'CC-BY-NC-ND', objectId: 'Stadsmuseet | F 1',
      thumb: `${THUMB_BASE}ab/cd.jpg`, full: `${THUMB_BASE}ab/cd.jpg`, fullKind: 'image',
      sourceUrl: 'https://stockholmskallan.stockholm.se/post/42', areas: ['city'],
    });
  });

  it('keeps an own original and source url when the row carries them', () => {
    const item = toListItem([7, 'x', '1900', 1900, 1900, 0, 1, 0, 1, '3e/x.jpg', '', 0, 'https://x.se/a.pdf', 'Alt', 'https://x.se/p'], index);
    expect(item).toMatchObject({ full: 'https://x.se/a.pdf', fullKind: 'pdf', alt: 'Alt', sourceUrl: 'https://x.se/p' });
  });
});

describe('gallery cards', () => {
  it('mark their thumbnails so the service worker leaves them to the browser cache', () => {
    const thumb = `${THUMB_BASE}3e/x.jpg`;
    expect(SOURCE_IMAGE_PATTERN.test(thumb)).toBe(true);
    expect(SOURCE_IMAGE_PATTERN.test(cardSrc(thumb))).toBe(false);
    expect(cardSrc('https://stockholmskallan.stockholm.se/a.jpg?v=2')).toBe('https://stockholmskallan.stockholm.se/a.jpg?v=2&galleri=1');
  });

  it('ask Stockholmskällan for a card-sized rendition, still marked for the service worker', () => {
    const thumb = `${THUMB_BASE}3e/x.jpg`;
    expect(presetSrc(thumb, 340)).toBe(`${THUMB_BASE}3e/x.jpg?preset=pl-340&galleri=1`);
    expect(SOURCE_IMAGE_PATTERN.test(presetSrc(thumb, 340))).toBe(false);
    expect(cardSrcSet(thumb)?.split(', ')).toHaveLength(CARD_PRESETS.length);
    expect(cardSrcSet(thumb)).toContain('preset=pl-220&galleri=1 220w');
    expect(cardSrcSet('https://example.se/a.jpg')).toBeUndefined();
  });

  it('show the first cards of a chapter, the remembered number later, never more than there are', () => {
    expect(shownIn({}, '1900', 40)).toBe(FIRST_CARDS);
    expect(shownIn({}, '1600', 3)).toBe(3);
    expect(shownIn({ 1900: 84 }, '1900', 40)).toBe(40);
  });
});
