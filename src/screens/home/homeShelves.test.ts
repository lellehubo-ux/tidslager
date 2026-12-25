import { describe, expect, it } from 'vitest';
import maps from '../../../public/data/kartor.json';
import type { ListItem } from '../../types';
import { pickCenturySpread } from './homeShelves';

const catalogue = maps as unknown as ListItem[];

describe('pickCenturySpread', () => {
  const picked = pickCenturySpread(catalogue, 10);

  it('picks at most n maps, all with a thumbnail and no duplicates', () => {
    expect(picked.length).toBeGreaterThan(0);
    expect(picked.length).toBeLessThanOrEqual(10);
    expect(picked.every((m) => m.thumb)).toBe(true);
    expect(new Set(picked.map((m) => m.id)).size).toBe(picked.length);
  });

  it('runs oldest first', () => {
    const years = picked.map((m) => m.year.from as number);
    expect([...years].sort((a, b) => a - b)).toEqual(years);
  });

  it('is deterministic and handles empty input', () => {
    expect(pickCenturySpread(catalogue, 10).map((m) => m.id)).toEqual(picked.map((m) => m.id));
    expect(pickCenturySpread([], 10)).toEqual([]);
  });
});
