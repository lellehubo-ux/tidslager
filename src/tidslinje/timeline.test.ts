import { describe, expect, it } from 'vitest';
import type { AreaIndex, ListItem } from '../types';
import { decadeLabel, findDecade, findItem, isMap, neighbours, ROWS_PER_STEP, rowsToShow, UNKNOWN_DECADE } from './timeline';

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

  it('shows one step of rows at first and keeps the remembered number within the decade', () => {
    expect(rowsToShow(undefined, 1164)).toBe(ROWS_PER_STEP);
    expect(rowsToShow(180, 1164)).toBe(180);
    expect(rowsToShow(0, 1164)).toBe(ROWS_PER_STEP);
    expect(rowsToShow(undefined, 12)).toBe(12);
    expect(rowsToShow(2000, 1164)).toBe(1164);
  });

  it('finds an item by id and tells maps from other types', () => {
    const items = [{ id: 1, type: 'Foto' }, { id: 2, type: 'Karta' }] as ListItem[];
    expect(findItem(items, 2)?.type).toBe('Karta');
    expect(findItem(items, 3)).toBeUndefined();
    expect(isMap({ type: 'Foto' })).toBe(false);
    expect(isMap({ type: 'Karta' })).toBe(true);
  });
});
