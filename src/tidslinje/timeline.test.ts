import { describe, expect, it } from 'vitest';
import type { AreaIndex, ListItem } from '../types';
import { decadeLabel, findDecade, findItem, isMap, neighbours, pagesToShow, UNKNOWN_DECADE } from './timeline';

const index: AreaIndex = {
  id: 'sodermalm',
  name: 'Södermalm',
  pattern: '',
  total: 6,
  decades: [
    { decade: '1620', count: 1, files: ['1620.json'] },
    { decade: '1880', count: 4, files: ['1880.json', '1880-2.json'] },
    { decade: UNKNOWN_DECADE, count: 1, files: ['okand.json'] },
  ],
};

describe('timeline', () => {
  it('labels decades in Swedish, and the unknown decade as without year', () => {
    expect(decadeLabel('1880')).toBe('1880-talet');
    expect(decadeLabel(UNKNOWN_DECADE)).toBe('Utan årtal');
  });

  it('finds the decades before and after, oldest first', () => {
    expect(neighbours(index, '1620')).toEqual({ prev: undefined, next: '1880' });
    expect(neighbours(index, '1880')).toEqual({ prev: '1620', next: UNKNOWN_DECADE });
    expect(neighbours(index, UNKNOWN_DECADE)).toEqual({ prev: '1880', next: undefined });
    expect(neighbours(index, '1990')).toEqual({});
  });

  it('finds a decade entry or nothing', () => {
    expect(findDecade(index, '1880')?.files).toHaveLength(2);
    expect(findDecade(index, '1990')).toBeUndefined();
  });

  it('keeps the number of shown pages within what exists', () => {
    expect(pagesToShow(undefined, 2)).toBe(1);
    expect(pagesToShow(2, 2)).toBe(2);
    expect(pagesToShow(5, 2)).toBe(2);
    expect(pagesToShow(0, 2)).toBe(1);
  });

  it('finds an item by id and tells maps from other types', () => {
    const items = [{ id: 1, type: 'Foto' }, { id: 2, type: 'Karta' }] as ListItem[];
    expect(findItem(items, 2)?.type).toBe('Karta');
    expect(findItem(items, 3)).toBeUndefined();
    expect(isMap({ type: 'Foto' })).toBe(false);
    expect(isMap({ type: 'Karta' })).toBe(true);
  });
});
