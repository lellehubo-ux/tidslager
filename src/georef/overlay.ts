// Laying one georeferenced map over another (Tona mellan åren). Each map's transform runs through its own
// local plane, so overlay pixel -> lat/lon -> base pixel is nearly but not exactly affine. A least-squares
// affine through a grid of sample points is accurate to well under a pixel at city scale.
import { leastSquares } from './linalg';
import type { GeoTransform, ImageSize } from './transform';

/** CSS matrix(a, b, c, d, e, f): base = (a·x + c·y + e, b·x + d·y + f) for an overlay pixel (x, y). */
export type CssMatrix = [number, number, number, number, number, number];

const GRID = 5; // 5 x 5 samples over the overlay image

export function overlayMatrix(base: GeoTransform, overlay: GeoTransform, overlaySize: ImageSize): CssMatrix | null {
  const rows: number[][] = [];
  const xs: number[] = [];
  const ys: number[] = [];
  for (let i = 0; i < GRID; i++) {
    for (let j = 0; j < GRID; j++) {
      const px = (overlaySize.width * i) / (GRID - 1);
      const py = (overlaySize.height * j) / (GRID - 1);
      const geo = overlay.toLatLon({ px, py });
      if (!geo) continue;
      const target = base.toPixel(geo);
      if (!Number.isFinite(target.px) || !Number.isFinite(target.py)) continue;
      rows.push([px, py, 1]);
      xs.push(target.px);
      ys.push(target.py);
    }
  }
  if (rows.length < 3) return null;
  try {
    const [a, c, e] = leastSquares(rows, xs);
    const [b, d, f] = leastSquares(rows, ys);
    return [a, b, c, d, e, f] as CssMatrix;
  } catch {
    return null;
  }
}

/** Where an overlay pixel lands on the base image with a given matrix. */
export function applyMatrix([a, b, c, d, e, f]: CssMatrix, x: number, y: number): { px: number; py: number } {
  return { px: a * x + c * y + e, py: b * x + d * y + f };
}

/** True if the overlay, placed with the matrix, covers any part of the base image. */
export function overlaps(m: CssMatrix, overlaySize: ImageSize, baseSize: ImageSize): boolean {
  const corners = [
    applyMatrix(m, 0, 0),
    applyMatrix(m, overlaySize.width, 0),
    applyMatrix(m, 0, overlaySize.height),
    applyMatrix(m, overlaySize.width, overlaySize.height),
  ];
  const minX = Math.min(...corners.map((p) => p.px));
  const maxX = Math.max(...corners.map((p) => p.px));
  const minY = Math.min(...corners.map((p) => p.py));
  const maxY = Math.max(...corners.map((p) => p.py));
  return maxX > 0 && minX < baseSize.width && maxY > 0 && minY < baseSize.height;
}
