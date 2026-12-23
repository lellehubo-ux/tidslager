// Small geometric helpers for checking control point sets.

/** Smallest / largest eigenvalue ratio below which a point set is a line. */
export const COLLINEAR_RATIO = 1e-5;

export function rmsSpread(xy: readonly (readonly [number, number])[]): number {
  const n = xy.length;
  const mx = xy.reduce((s, p) => s + p[0], 0) / n;
  const my = xy.reduce((s, p) => s + p[1], 0) / n;
  return Math.sqrt(xy.reduce((s, p) => s + (p[0] - mx) ** 2 + (p[1] - my) ** 2, 0) / n);
}

/** Collinearity from the eigenvalues of the 2x2 covariance matrix. */
export function isCollinear(xs: readonly number[], ys: readonly number[]): boolean {
  const n = xs.length;
  const mx = xs.reduce((s, v) => s + v, 0) / n;
  const my = ys.reduce((s, v) => s + v, 0) / n;
  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  for (let i = 0; i < n; i++) {
    const dx = (xs[i] as number) - mx;
    const dy = (ys[i] as number) - my;
    sxx += dx * dx;
    syy += dy * dy;
    sxy += dx * dy;
  }
  const half = (sxx + syy) / 2;
  const root = Math.sqrt(Math.max(0, half * half - (sxx * syy - sxy * sxy)));
  const big = half + root;
  const small = half - root;
  return !(big > 0) || small / big < COLLINEAR_RATIO;
}

export function rms(values: readonly number[]): number {
  return Math.sqrt(values.reduce((s, v) => s + v * v, 0) / values.length);
}
