// Public types for georeferencing. Re-exported from transform.ts.

import type { Method } from './models';
import type { LatLon } from './plane';

/** A control point: pixel position in the zoom image and its real position. */
export interface ControlPoint {
  px: number;
  py: number;
  lat: number;
  lon: number;
}

export interface Pixel {
  px: number;
  py: number;
}

export interface ImageSize {
  width: number;
  height: number;
}

export type GeorefErrorCode =
  | 'too-few-points'
  | 'invalid-input'
  | 'coincident'
  | 'collinear'
  | 'singular';

/** Raised for input the fit refuses. `code` is stable for UI mapping. */
export class GeorefError extends Error {
  readonly code: GeorefErrorCode;
  constructor(code: GeorefErrorCode, message: string) {
    super(message);
    this.name = 'GeorefError';
    this.code = code;
  }
}

export interface Residual {
  /** Index into the input control points. */
  index: number;
  /** Fitted minus given pixel position. */
  dpx: number;
  dpy: number;
  /** Length of (dpx, dpy). */
  px: number;
  /** Ground distance between the given position and where its pixel maps back. */
  m: number;
}

export interface GeoTransform {
  method: Method;
  pointCount: number;
  /**
   * Observations minus unknowns (2n - params). Zero means the fit passes
   * exactly through every point and the residuals say nothing about accuracy.
   */
  redundancy: number;
  /** Origin of the local plane (centroid of the control points). */
  origin: LatLon;
  toPixel(p: LatLon): Pixel;
  /** Null only if the polynomial inverse fails to converge (far outside the points). */
  toLatLon(p: Pixel): LatLon | null;
  /** Ground metres per image pixel at a position (defaults to the origin). */
  metresPerPixel(at?: LatLon): number;
  residuals: Residual[];
  rmsPx: number;
  rmsM: number;
  maxPx: number;
  maxM: number;
}

export interface FitOptions {
  /** 'auto' (default) picks by point count, see chooseMethod. */
  method?: Method | 'auto';
}
