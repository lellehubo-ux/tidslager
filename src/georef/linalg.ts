// Small dense linear algebra for least-squares fitting of control points.
// The systems here are tiny (at most 6 unknowns per axis), so a plain
// normal-equations solve with Gaussian elimination is enough, provided the
// inputs are normalised to order-of-one magnitudes (the callers do that).

/** Thrown when a system has no unique solution (rank deficient or near it). */
export class SingularMatrixError extends Error {
  constructor(message = 'Matrix is singular or nearly singular') {
    super(message);
    this.name = 'SingularMatrixError';
  }
}

/**
 * Relative pivot threshold. A pivot smaller than this times the largest
 * absolute entry of the matrix counts as zero.
 */
export const PIVOT_EPS = 1e-10;

/**
 * Solve the square system M x = c by Gaussian elimination with partial
 * pivoting. Does not modify its inputs.
 */
export function solveLinear(m: readonly (readonly number[])[], c: readonly number[]): number[] {
  const n = m.length;
  if (n === 0 || c.length !== n || m.some((row) => row.length !== n)) {
    throw new Error('solveLinear: matrix must be square and match the right-hand side');
  }
  // Augmented working copy.
  const a = m.map((row, i) => [...row, c[i] as number]);
  let scale = 0;
  for (const row of m) for (const v of row) scale = Math.max(scale, Math.abs(v));
  if (!Number.isFinite(scale) || scale === 0) throw new SingularMatrixError();
  const tol = scale * PIVOT_EPS;

  for (let col = 0; col < n; col++) {
    // Partial pivoting: bring the largest remaining entry to the diagonal.
    let best = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(at(a, r, col)) > Math.abs(at(a, best, col))) best = r;
    }
    if (Math.abs(at(a, best, col)) <= tol) throw new SingularMatrixError();
    if (best !== col) {
      const tmp = a[col] as number[];
      a[col] = a[best] as number[];
      a[best] = tmp;
    }
    const pivotRow = a[col] as number[];
    const pivot = pivotRow[col] as number;
    for (let r = col + 1; r < n; r++) {
      const row = a[r] as number[];
      const f = (row[col] as number) / pivot;
      if (f === 0) continue;
      for (let k = col; k <= n; k++) row[k] = (row[k] as number) - f * (pivotRow[k] as number);
    }
  }

  // Back substitution.
  const x = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    const row = a[r] as number[];
    let s = row[n] as number;
    for (let k = r + 1; k < n; k++) s -= (row[k] as number) * (x[k] as number);
    x[r] = s / (row[r] as number);
  }
  return x;
}

/**
 * Least-squares solution of the overdetermined system A x ~ b via the normal
 * equations (A^T A) x = A^T b. A has one row per observation.
 * Throws SingularMatrixError when the columns of A are (nearly) dependent.
 */
export function leastSquares(a: readonly (readonly number[])[], b: readonly number[]): number[] {
  const rows = a.length;
  if (rows === 0 || b.length !== rows) {
    throw new Error('leastSquares: need at least one row and a matching right-hand side');
  }
  const cols = (a[0] as readonly number[]).length;
  if (rows < cols) throw new SingularMatrixError('Fewer observations than unknowns');
  const n: number[][] = Array.from({ length: cols }, () => new Array<number>(cols).fill(0));
  const c = new Array<number>(cols).fill(0);
  for (let r = 0; r < rows; r++) {
    const row = a[r] as readonly number[];
    if (row.length !== cols) throw new Error('leastSquares: ragged design matrix');
    const br = b[r] as number;
    for (let i = 0; i < cols; i++) {
      const ri = row[i] as number;
      c[i] = (c[i] as number) + ri * br;
      const ni = n[i] as number[];
      for (let j = i; j < cols; j++) ni[j] = (ni[j] as number) + ri * (row[j] as number);
    }
  }
  // Mirror the upper triangle.
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < i; j++) (n[i] as number[])[j] = (n[j] as number[])[i] as number;
  }
  return solveLinear(n, c);
}

function at(a: number[][], r: number, c: number): number {
  return (a[r] as number[])[c] as number;
}
