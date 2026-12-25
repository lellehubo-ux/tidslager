import { describe, expect, it } from 'vitest';
import type { ListItem } from '../types';
import { makeRound, playable, random } from './detective';

const map = (id: number, from: number | null, zoom = true) =>
  ({ id, year: { from, to: from, label: String(from) }, zoom: zoom ? `${id}.jpg` : undefined }) as unknown as ListItem;

const items = [map(1, 1640), map(2, 1733), map(3, 1855), map(4, 1909), map(5, 1960), map(6, null), map(7, 1860, false)];

describe('Kartdetektiven', () => {
  it('plays only maps with a zoom image and a year known to within ten years', () => {
    const wide = { ...map(8, 1500), year: { from: 1500, to: 1980, label: '1500 till 1980' } } as ListItem;
    expect(playable([...items, wide]).map((m) => m.id)).toEqual([1, 2, 3, 4, 5]);
  });

  it('leaves out copies made more than ten years later, but keeps sheets of an older series', () => {
    const copy = { ...map(9, 1674), made: 1916 } as ListItem;
    const nearCopy = { ...map(10, 1855), made: 1860 } as ListItem;
    const seriesSheet = { ...map(11, 1909), made: 1862 } as ListItem;
    expect(playable([copy, nearCopy, seriesSheet]).map((m) => m.id)).toEqual([10, 11]);
  });

  it('gives three options sorted by year, one of them the answer, all 15+ years apart', () => {
    for (let seed = 1; seed < 50; seed++) {
      const round = makeRound(items, seed)!;
      expect(round.options).toHaveLength(3);
      expect(round.options).toContain(round.answer);
      const years = round.options.map((m) => m.year.from as number);
      expect([...years].sort((a, b) => a - b)).toEqual(years);
      expect(years[1]! - years[0]!).toBeGreaterThanOrEqual(15);
      expect(years[2]! - years[1]!).toBeGreaterThanOrEqual(15);
    }
  });

  it('is the same round for the same seed', () => {
    expect(makeRound(items, 7)).toEqual(makeRound(items, 7));
  });

  it('keeps the detail away from the edges', () => {
    const round = makeRound(items, 3)!;
    expect(round.focus.x).toBeGreaterThanOrEqual(0.3);
    expect(round.focus.x).toBeLessThanOrEqual(0.7);
  });

  it('gives up when there are too few maps', () => {
    expect(makeRound([map(1, 1700), map(2, 1705)], 1)).toBeNull();
  });

  it('draws numbers in [0, 1)', () => {
    const next = random(42);
    for (let i = 0; i < 100; i++) {
      const v = next();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});
