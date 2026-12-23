// Where the user's pin goes on a georeferenced map, and how large its uncertainty ring is.
import { placeOnImage, type GeoTransform, type ImageSize, type LatLon } from './transform';

export interface Pin {
  inside: boolean;
  px: number;
  py: number;
  /** Uncertainty of map and position together, rounded up to 5 m for display. */
  metres: number;
  /** The same uncertainty in image pixels, for the ring. */
  radiusPx: number;
}

/**
 * The map's own error (RMS of the control points) and the device's accuracy are independent,
 * so they add as a root sum of squares.
 */
export function placePin(t: GeoTransform, size: ImageSize, position: LatLon, accuracyM: number): Pin {
  const { px, py, inside } = placeOnImage(t, position, size);
  const combined = Math.hypot(t.rmsM, Number.isFinite(accuracyM) ? accuracyM : 0);
  const metres = Math.max(5, Math.ceil(combined / 5) * 5);
  const perPixel = t.metresPerPixel(position);
  const radiusPx = Number.isFinite(perPixel) && perPixel > 0 ? metres / perPixel : 0;
  return { inside, px, py, metres, radiusPx };
}
