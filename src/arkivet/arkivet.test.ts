import { describe, expect, it } from 'vitest';
import type { ListItem, MapMaker } from '../types';
import { formatBytes, fileInfo, isTooLarge } from './fileInfo';
import { areasIn, filterByArea, sortByYear, yearText } from './maps';
import { mapsOf, splitMakers } from './makers';

const year = (from: number | null, label = String(from)) => ({ from, to: from, label });
const item = (id: number, from: number | null, areas: string[] = []) =>
  ({ id, year: year(from), areas }) as unknown as ListItem;
const maker = (slug: string, kind: MapMaker['kind'], count: number): MapMaker => ({
  slug,
  name: slug,
  kind,
  variants: [],
  mapIds: Array.from({ length: count }, (_, i) => i + 1),
});

describe('maps', () => {
  it('sorts oldest first with unknown years last', () => {
    const sorted = sortByYear([item(3, null), item(2, 1850), item(1, 1625), item(4, 1850)]);
    expect(sorted.map((i) => i.id)).toEqual([1, 2, 4, 3]);
  });

  it('filters on area and keeps all without a filter', () => {
    const items = [item(1, 1700, ['city']), item(2, 1800, ['sodermalm']), item(3, 1900)];
    expect(filterByArea(items, 'city').map((i) => i.id)).toEqual([1]);
    expect(filterByArea(items, null)).toHaveLength(3);
  });

  it('lists the areas that occur', () => {
    expect(areasIn([item(1, 1, ['city', 'sodermalm']), item(2, 2, ['city'])])).toEqual(['city', 'sodermalm']);
  });

  it('shows tid verbatim and falls back to the parsed year when tid is "-"', () => {
    expect(yearText({ year: year(1802, '1802 till 1803') })).toBe('1802 till 1803');
    expect(yearText({ year: year(2005, '-') })).toBe('2005');
    expect(yearText({ year: year(null, '-') })).toBe('');
  });
});

describe('makers', () => {
  it('gives people with at least 3 maps a page and collects institutions separately', () => {
    const { people, institutions, others } = splitMakers([
      maker('two', 'person', 2),
      maker('three', 'person', 3),
      maker('many', 'person', 9),
      maker('kontor', 'institution', 20),
      maker('one', 'person', 1),
    ]);
    expect(people.map((m) => m.slug)).toEqual(['many', 'three']);
    expect(institutions.map((m) => m.slug)).toEqual(['kontor']);
    expect(others.map((m) => m.slug)).toEqual(['one', 'two']);
  });

  it('returns the maker maps oldest first and skips unknown ids', () => {
    const items = [item(1, 1900), item(2, 1700), item(3, 1800)];
    expect(mapsOf({ mapIds: [1, 2, 99] }, items).map((i) => i.id)).toEqual([2, 1]);
  });
});

describe('fileInfo', () => {
  it('formats sizes with a decimal comma', () => {
    expect(formatBytes(512)).toBe('512 byte');
    expect(formatBytes(318715)).toBe('311 kB');
    expect(formatBytes(2400000)).toBe('2,3 MB');
  });

  it('names the kind and size, or only the kind when the size is unknown', () => {
    expect(fileInfo({ fullKind: 'pdf', fullBytes: 2400000 })).toBe('PDF, 2,3 MB');
    expect(fileInfo({ fullKind: 'unknown' })).toBe('Fil');
  });

  it('blocks only originals over the profile limit, never those of unknown size or without a limit', () => {
    const limit = 20 * 1024 * 1024;
    expect(isTooLarge({ fullBytes: limit + 1 }, limit)).toBe(true);
    expect(isTooLarge({ fullBytes: limit }, limit)).toBe(false);
    expect(isTooLarge({}, limit)).toBe(false);
    expect(isTooLarge({ fullBytes: 96 * 1024 * 1024 }, undefined)).toBe(false);
  });
});
