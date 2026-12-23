// Checks every committed control point file: it must fit, and no point may sit far off the others.
import { describe, expect, it } from 'vitest';
import type { GeorefFile, GeorefIndexEntry } from '../types';
import { fitTransform, isInsideImage } from './transform';

const files = import.meta.glob<GeorefFile>('../../public/data/georef/[0-9]*.json', { eager: true, import: 'default' });
const [index] = Object.values(
  import.meta.glob<GeorefIndexEntry[]>('../../public/data/georef/index.json', { eager: true, import: 'default' }),
);

// A point this far from the fitted surface is almost certainly clicked in the wrong place.
const MAX_POINT_ERROR_M = 60;

const fileName = (path: string) => path.split('/').pop() ?? path;

describe('georef data', () => {
  it('lists every file in the index', () => {
    expect((index ?? []).map((e) => `${e.mapId}.json`).sort()).toEqual(Object.keys(files).map(fileName).sort());
  });

  for (const [path, file] of Object.entries(files)) {
    describe(fileName(path), () => {
      const t = fitTransform(file.points, { method: file.method ?? 'auto' });

      it('matches its file name and index entry', () => {
        expect(`${file.mapId}.json`).toBe(fileName(path));
        expect(index?.find((e) => e.mapId === file.mapId)?.pointCount).toBe(file.points.length);
      });

      it('has every point on the image and a source', () => {
        for (const p of file.points) {
          expect(isInsideImage(p, file.image)).toBe(true);
          expect(p.source).toMatch(/^OSM (node|way|relation)\/\d+$/);
        }
      });

      it('fits without outliers', () => {
        for (const r of t.residuals) {
          expect(r.m, file.points[r.index]?.name).toBeLessThan(MAX_POINT_ERROR_M);
        }
      });
    });
  }
});
