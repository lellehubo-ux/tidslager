import { describe, expect, it } from 'vitest';
import sheet1909 from '../../public/data/georef/31557.json';
import map1855 from '../../public/data/georef/9736.json';
import type { GeorefFile } from '../types';
import { applyMatrix, overlaps, overlayMatrix } from './overlay';
import { fitTransform } from './transform';

const fit = (f: GeorefFile) => fitTransform(f.points, { method: f.method ?? 'auto' });
const base = map1855 as GeorefFile;
const over = sheet1909 as GeorefFile;

describe('overlayMatrix', () => {
  const tBase = fit(base);
  const tOver = fit(over);
  const m = overlayMatrix(tBase, tOver, over.image);

  it('places every 1909 control point where the 1855 map has the same position', () => {
    expect(m).not.toBeNull();
    for (const p of over.points) {
      const placed = applyMatrix(m!, p.px, p.py);
      const direct = tBase.toPixel(tOver.toLatLon({ px: p.px, py: p.py })!);
      expect(Math.hypot(placed.px - direct.px, placed.py - direct.py)).toBeLessThan(0.5);
    }
  });

  it('puts the 1909 Storkyrkan near the 1855 Storkyrkan', () => {
    const p = over.points.find((q) => q.name === 'Storkyrkan')!;
    const q = base.points.find((r) => r.name === 'Storkyrkan')!;
    const placed = applyMatrix(m!, p.px, p.py);
    // Both maps' own errors add up: about 30 m on the 1855 map, at roughly 1.8 m per pixel.
    expect(Math.hypot(placed.px - q.px, placed.py - q.py)).toBeLessThan(30);
  });

  it('knows the two maps overlap, and that a far-away map does not', () => {
    expect(overlaps(m!, over.image, base.image)).toBe(true);
    const far: typeof m = [1, 0, 0, 1, 10_000, 10_000];
    expect(overlaps(far, over.image, base.image)).toBe(false);
  });
});

describe('mapPairs', () => {
  it('pairs 1855 and 1909 with the detailed 1909 sheet as the base', async () => {
    const { fitAll, mapPairs, pairSegment } = await import('./pairs');
    const pairs = mapPairs(fitAll([base, over]));
    expect(pairs.map(pairSegment)).toEqual(['31557-9736']);
  });

  it('leaves out a file that does not fit', async () => {
    const { fitAll } = await import('./pairs');
    const broken: GeorefFile = { ...over, points: over.points.slice(0, 2), method: 'affine' };
    expect(fitAll([broken, base])).toHaveLength(1);
  });
});
