// The three plane -> pixel models, fitted in normalised plane coordinates.
//
// Coordinates fed to these models are (u, w) = (east / s, south / s), where s
// is the RMS distance of the control points from their centroid. Using south
// instead of north makes an ordinary north-up map a proper rotation of the
// image frame (image y grows downwards), so Helmert needs no reflection.
// Normalising keeps the normal equations well conditioned, including the
// squared terms of the polynomial.

import { leastSquares } from './linalg';

export type Method = 'helmert' | 'affine' | 'polynomial';

/** Number of unknowns per model (both axes together). */
export const PARAM_COUNT: Record<Method, number> = { helmert: 4, affine: 6, polynomial: 12 };

/** Minimum control points per model. */
export const MIN_POINTS: Record<Method, number> = { helmert: 2, affine: 3, polynomial: 6 };

export type Vec2 = [number, number];
/** Row-major 2x2: [[dpx/du, dpx/dw], [dpy/du, dpy/dw]]. */
export type Mat2 = [[number, number], [number, number]];

export interface Model {
  method: Method;
  /** Fitted coefficients, in the order documented per model. */
  params: number[];
  forward(u: number, w: number): Vec2;
  jacobian(u: number, w: number): Mat2;
  /** Pixel -> normalised plane. Null if no solution was found. */
  inverse(px: number, py: number): Vec2 | null;
}

export interface Samples {
  u: readonly number[];
  w: readonly number[];
  px: readonly number[];
  py: readonly number[];
}

/** Inverse of p = J q + t for a constant 2x2 J; null if J is singular. */
function invertLinear(j: Mat2, t: Vec2, px: number, py: number): Vec2 | null {
  const [[a, b], [c, d]] = j;
  const det = a * d - b * c;
  const norm = Math.max(Math.abs(a), Math.abs(b), Math.abs(c), Math.abs(d));
  if (!(Math.abs(det) > 1e-12 * norm * norm)) return null;
  const dx = px - t[0];
  const dy = py - t[1];
  return [(d * dx - b * dy) / det, (-c * dx + a * dy) / det];
}

/**
 * Similarity (Helmert, 4 parameters): uniform scale, rotation, translation.
 * params = [a, b, tx, ty] with px = a u - b w + tx, py = b u + a w + ty.
 */
export function fitHelmert(s: Samples): Model {
  const rows: number[][] = [];
  const rhs: number[] = [];
  for (let i = 0; i < s.u.length; i++) {
    const u = s.u[i] as number;
    const w = s.w[i] as number;
    rows.push([u, -w, 1, 0]);
    rhs.push(s.px[i] as number);
    rows.push([w, u, 0, 1]);
    rhs.push(s.py[i] as number);
  }
  const p = leastSquares(rows, rhs);
  const [a, b, tx, ty] = p as [number, number, number, number];
  const j: Mat2 = [
    [a, -b],
    [b, a],
  ];
  return {
    method: 'helmert',
    params: p,
    forward: (u, w) => [a * u - b * w + tx, b * u + a * w + ty],
    jacobian: () => j,
    inverse: (px, py) => invertLinear(j, [tx, ty], px, py),
  };
}

/**
 * Affine (6 parameters). params = [p0, p1, p2, q0, q1, q2] with
 * px = p0 + p1 u + p2 w, py = q0 + q1 u + q2 w.
 */
export function fitAffine(s: Samples): Model {
  const rows = s.u.map((u, i) => [1, u, s.w[i] as number]);
  const p = leastSquares(rows, s.px);
  const q = leastSquares(rows, s.py);
  const [p0, p1, p2] = p as [number, number, number];
  const [q0, q1, q2] = q as [number, number, number];
  const j: Mat2 = [
    [p1, p2],
    [q1, q2],
  ];
  return {
    method: 'affine',
    params: [...p, ...q],
    forward: (u, w) => [p0 + p1 * u + p2 * w, q0 + q1 * u + q2 * w],
    jacobian: () => j,
    inverse: (px, py) => invertLinear(j, [p0, q0], px, py),
  };
}

function polyTerms(u: number, w: number): number[] {
  return [1, u, w, u * u, u * w, w * w];
}

function polyEval(c: readonly number[], u: number, w: number): number {
  const t = polyTerms(u, w);
  let sum = 0;
  for (let i = 0; i < 6; i++) sum += (c[i] as number) * (t[i] as number);
  return sum;
}

/** Gradient [d/du, d/dw] of a second-order polynomial. */
function polyGrad(c: readonly number[], u: number, w: number): Vec2 {
  const [, c1, c2, c3, c4, c5] = c as [number, number, number, number, number, number];
  return [c1 + 2 * c3 * u + c4 * w, c2 + c4 * u + 2 * c5 * w];
}

export const NEWTON_MAX_ITER = 50;
/** Convergence tolerance in pixels. */
export const NEWTON_TOL_PX = 1e-9;

/**
 * Second-order polynomial (12 parameters). params = 6 coefficients for px
 * then 6 for py, each over the terms [1, u, w, u^2, u w, w^2].
 * The inverse is solved per call by Newton iteration on the fitted forward
 * polynomial, started from an affine fit of the same points, so forward and
 * inverse are consistent with each other.
 */
export function fitPolynomial(s: Samples): Model {
  const rows = s.u.map((u, i) => polyTerms(u, s.w[i] as number));
  const p = leastSquares(rows, s.px);
  const q = leastSquares(rows, s.py);
  const seed = fitAffine(s);
  const forward = (u: number, w: number): Vec2 => [polyEval(p, u, w), polyEval(q, u, w)];
  const jacobian = (u: number, w: number): Mat2 => [polyGrad(p, u, w), polyGrad(q, u, w)];

  const inverse = (px: number, py: number): Vec2 | null => {
    const start = seed.inverse(px, py);
    if (!start) return null;
    let [u, w] = start;
    for (let iter = 0; iter < NEWTON_MAX_ITER; iter++) {
      const [fx, fy] = forward(u, w);
      const ex = fx - px;
      const ey = fy - py;
      if (Math.hypot(ex, ey) < NEWTON_TOL_PX) return [u, w];
      const step = invertLinear(jacobian(u, w), [0, 0], ex, ey);
      if (!step) return null;
      u -= step[0];
      w -= step[1];
      if (!Number.isFinite(u) || !Number.isFinite(w)) return null;
    }
    const [fx, fy] = forward(u, w);
    // Accept a near-converged answer (well below any visible pixel error).
    return Math.hypot(fx - px, fy - py) < 1e-6 ? [u, w] : null;
  };

  return { method: 'polynomial', params: [...p, ...q], forward, jacobian, inverse };
}

export const FITTERS: Record<Method, (s: Samples) => Model> = {
  helmert: fitHelmert,
  affine: fitAffine,
  polynomial: fitPolynomial,
};
