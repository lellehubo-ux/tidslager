import { describe, expect, it } from 'vitest';
import { leastSquares, SingularMatrixError, solveLinear } from './linalg';

describe('solveLinear', () => {
  it('solves a 3x3 system that needs pivoting', () => {
    // First pivot is zero, so partial pivoting must swap rows.
    const m = [
      [0, 2, 1],
      [1, 1, 1],
      [2, 1, 3],
    ];
    const x = [1, -2, 3];
    const c = m.map((row) => row.reduce((s, v, i) => s + v * (x[i] as number), 0));
    const got = solveLinear(m, c);
    got.forEach((v, i) => expect(v).toBeCloseTo(x[i] as number, 12));
  });

  it('does not modify its inputs', () => {
    const m = [
      [4, 1],
      [1, 3],
    ];
    const c = [1, 2];
    solveLinear(m, c);
    expect(m).toEqual([
      [4, 1],
      [1, 3],
    ]);
    expect(c).toEqual([1, 2]);
  });

  it('refuses a singular matrix', () => {
    expect(() =>
      solveLinear(
        [
          [1, 2],
          [2, 4],
        ],
        [1, 2],
      ),
    ).toThrow(SingularMatrixError);
    expect(() => solveLinear([[0]], [1])).toThrow(SingularMatrixError);
  });

  it('refuses mismatched shapes', () => {
    expect(() => solveLinear([[1, 2]], [1])).toThrow();
  });
});

describe('leastSquares', () => {
  it('recovers an exact linear relation', () => {
    // y = 2 + 3a - b over a handful of rows.
    const a = [
      [1, 0, 0],
      [1, 1, 0],
      [1, 0, 1],
      [1, 2, 5],
      [1, -1, 3],
    ];
    const b = a.map(([, p, q]) => 2 + 3 * (p as number) - (q as number));
    const x = leastSquares(a, b);
    expect(x[0]).toBeCloseTo(2, 10);
    expect(x[1]).toBeCloseTo(3, 10);
    expect(x[2]).toBeCloseTo(-1, 10);
  });

  it('gives the mean for a constant model, the classic least-squares answer', () => {
    const x = leastSquares([[1], [1], [1], [1]], [1, 2, 3, 6]);
    expect(x[0]).toBeCloseTo(3, 12);
  });

  it('fits a line to noisy data with zero-sum residuals', () => {
    const ts = [0, 1, 2, 3, 4, 5];
    const noise = [0.1, -0.2, 0.05, 0.15, -0.1, 0.0];
    const b = ts.map((t, i) => 1 + 0.5 * t + (noise[i] as number));
    const x = leastSquares(
      ts.map((t) => [1, t]),
      b,
    );
    const res = ts.map((t, i) => (x[0] as number) + (x[1] as number) * t - (b[i] as number));
    expect(res.reduce((s, r) => s + r, 0)).toBeCloseTo(0, 12);
    expect(res.reduce((s, r, i) => s + r * (ts[i] as number), 0)).toBeCloseTo(0, 12);
  });

  it('refuses dependent columns and too few rows', () => {
    expect(() =>
      leastSquares(
        [
          [1, 2],
          [2, 4],
          [3, 6],
        ],
        [1, 2, 3],
      ),
    ).toThrow(SingularMatrixError);
    expect(() => leastSquares([[1, 2]], [1])).toThrow(SingularMatrixError);
  });
});
