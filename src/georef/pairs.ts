// Which georeferenced maps can be faded into each other (Tona mellan åren), and how to lay one over the other.
import type { GeorefFile } from '../types';
import { overlaps, overlayMatrix, type CssMatrix } from './overlay';
import { fitTransform, type GeoTransform } from './transform';

export interface Fitted {
  file: GeorefFile;
  transform: GeoTransform;
}

export interface MapPair {
  /** The more detailed map: its frame is what the screen shows. */
  base: Fitted;
  /** Drawn on top of the base with `matrix`, faded in and out. */
  overlay: Fitted;
  matrix: CssMatrix;
}

/** Fits every file; a file that does not fit is left out instead of breaking the list. */
export function fitAll(files: readonly GeorefFile[]): Fitted[] {
  const fitted: Fitted[] = [];
  for (const file of files) {
    try {
      fitted.push({ file, transform: fitTransform(file.points, { method: file.method ?? 'auto' }) });
    } catch (error) {
      console.error('Georef fit failed', (error as Error).name);
    }
  }
  return fitted;
}

/** Every pair of maps that overlap on the ground. The base is the map with fewer metres per pixel. */
export function mapPairs(fitted: readonly Fitted[]): MapPair[] {
  const pairs: MapPair[] = [];
  for (let i = 0; i < fitted.length; i++) {
    for (let j = i + 1; j < fitted.length; j++) {
      const [a, b] = [fitted[i] as Fitted, fitted[j] as Fitted];
      const [base, overlay] = a.transform.metresPerPixel() <= b.transform.metresPerPixel() ? [a, b] : [b, a];
      const matrix = overlayMatrix(base.transform, overlay.transform, overlay.file.image);
      if (matrix && overlaps(matrix, overlay.file.image, base.file.image)) pairs.push({ base, overlay, matrix });
    }
  }
  return pairs;
}

/** Route segment for a pair, "<baseId>-<overlayId>". */
export function pairSegment(pair: MapPair): string {
  return `${pair.base.file.mapId}-${pair.overlay.file.mapId}`;
}
