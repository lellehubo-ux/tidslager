// Georeferencing of a historical map's zoom image from control points.
//
// Pure maths, no UI: fit a plane -> pixel transform from control points
// (pixel position in data/zoom/<id>.jpg paired with lat/lon), then place a
// lat/lon as a pin on the image, or read a lat/lon from a pixel. See
// plane.ts for the projection choice and models.ts for the three models.

import { SingularMatrixError } from './linalg';
import { FITTERS, MIN_POINTS, PARAM_COUNT, type Method, type Model, type Samples } from './models';
import { COLLINEAR_RATIO, isCollinear, rms, rmsSpread } from './geometry';
import { centroid, makeLocalPlane, type LatLon, type LocalPlane, type PlanePoint } from './plane';

export type { LatLon } from './plane';
export type { Method } from './models';
export { COLLINEAR_RATIO };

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

/**
 * Automatic choice by point count. The polynomial is used only from 8 points,
 * so it has redundancy to show its error (a second-order surface through
 * exactly 6 points swings wildly between them). Affine from 3, Helmert for 2.
 */
export function chooseMethod(pointCount: number): Method {
  if (pointCount >= 8) return 'polynomial';
  if (pointCount >= 3) return 'affine';
  return 'helmert';
}


export function fitTransform(points: readonly ControlPoint[], options: FitOptions = {}): GeoTransform {
  const requested = options.method ?? 'auto';
  const method = requested === 'auto' ? chooseMethod(points.length) : requested;
  if (!(method in FITTERS)) throw new GeorefError('invalid-input', `Unknown method: ${String(method)}`);
  const min = MIN_POINTS[method];
  if (points.length < min) {
    throw new GeorefError('too-few-points', `${method} needs at least ${min} control points, got ${points.length}`);
  }
  points.forEach(validatePoint);

  const plane = makeLocalPlane(centroid(points));
  const metric = points.map((p) => plane.toPlane(p));
  const scale = rmsSpread(metric.map((m) => [m.x, m.y]));
  if (!(scale > 0.01)) throw new GeorefError('coincident', 'All control points share the same position on the ground');
  if (!(rmsSpread(points.map((p) => [p.px, p.py])) > 1e-6)) {
    throw new GeorefError('coincident', 'All control points share the same pixel');
  }

  const samples: Samples = {
    u: metric.map((m) => m.x / scale),
    w: metric.map((m) => -m.y / scale),
    px: points.map((p) => p.px),
    py: points.map((p) => p.py),
  };
  if (method !== 'helmert') {
    if (isCollinear(samples.u, samples.w)) {
      throw new GeorefError('collinear', `${method} needs control points that do not lie on one line (on the ground)`);
    }
    if (isCollinear(samples.px, samples.py)) {
      throw new GeorefError('collinear', `${method} needs control points that do not lie on one line (in the image)`);
    }
  }

  let model: Model;
  try {
    model = FITTERS[method](samples);
  } catch (err) {
    if (err instanceof SingularMatrixError) {
      throw new GeorefError('singular', `The control points do not determine a unique ${method} transform`);
    }
    throw err;
  }
  if (!jacobianScale(model, 0, 0)) {
    throw new GeorefError('singular', 'The fitted transform collapses the map onto a line');
  }
  return buildTransform(method, model, plane, scale, points, metric);
}

function buildTransform(
  method: Method,
  model: Model,
  plane: LocalPlane,
  scale: number,
  points: readonly ControlPoint[],
  metric: readonly PlanePoint[],
): GeoTransform {
  const toPixel = (p: LatLon): Pixel => {
    const m = plane.toPlane(p);
    const [px, py] = model.forward(m.x / scale, -m.y / scale);
    return { px, py };
  };
  const toLatLon = (p: Pixel): LatLon | null => {
    const q = model.inverse(p.px, p.py);
    return q ? plane.toLatLon({ x: q[0] * scale, y: -q[1] * scale }) : null;
  };
  const metresPerPixel = (at: LatLon = plane.origin): number => {
    const m = plane.toPlane(at);
    const k = jacobianScale(model, m.x / scale, -m.y / scale);
    return k ? scale / k : Number.POSITIVE_INFINITY;
  };

  const residuals: Residual[] = points.map((cp, index) => {
    const fit = toPixel(cp);
    const dpx = fit.px - cp.px;
    const dpy = fit.py - cp.py;
    const px = Math.hypot(dpx, dpy);
    const back = model.inverse(cp.px, cp.py);
    const given = metric[index] as PlanePoint;
    const m = back
      ? Math.hypot(back[0] * scale - given.x, -back[1] * scale - given.y)
      : px * metresPerPixel(cp);
    return { index, dpx, dpy, px, m };
  });

  return {
    method,
    pointCount: points.length,
    redundancy: 2 * points.length - PARAM_COUNT[method],
    origin: plane.origin,
    toPixel,
    toLatLon,
    metresPerPixel,
    residuals,
    rmsPx: rms(residuals.map((r) => r.px)),
    rmsM: rms(residuals.map((r) => r.m)),
    maxPx: Math.max(...residuals.map((r) => r.px)),
    maxM: Math.max(...residuals.map((r) => r.m)),
  };
}

/** True if a pixel lies on the image, optionally with a margin (px) inside the edge. */
export function isInsideImage(p: Pixel, size: ImageSize, marginPx = 0): boolean {
  return p.px >= marginPx && p.py >= marginPx && p.px <= size.width - marginPx && p.py <= size.height - marginPx;
}

/** Where a position lands on the image, and whether that is on the image at all. */
export function placeOnImage(t: GeoTransform, p: LatLon, size: ImageSize): Pixel & { inside: boolean } {
  const pixel = toFinitePixel(t.toPixel(p));
  return { ...pixel, inside: isInsideImage(pixel, size) };
}

function toFinitePixel(p: Pixel): Pixel {
  return Number.isFinite(p.px) && Number.isFinite(p.py) ? p : { px: Number.NaN, py: Number.NaN };
}

function validatePoint(p: ControlPoint, i: number): void {
  const ok =
    [p.px, p.py, p.lat, p.lon].every(Number.isFinite) && Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 180;
  if (!ok) throw new GeorefError('invalid-input', `Control point ${i} has a missing or out-of-range coordinate`);
}

/** Pixels per normalised plane unit (sqrt of |det J|), or 0 if degenerate. */
function jacobianScale(model: Model, u: number, w: number): number {
  const [[a, b], [c, d]] = model.jacobian(u, w);
  const det = Math.abs(a * d - b * c);
  const norm = Math.max(Math.abs(a), Math.abs(b), Math.abs(c), Math.abs(d));
  return det > 1e-12 * norm * norm ? Math.sqrt(det) : 0;
}

