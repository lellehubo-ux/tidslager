import { describe, expect, it } from 'vitest';
import { centroid, makeLocalPlane, type LatLon } from './plane';
import {
  chooseMethod,
  fitTransform,
  GeorefError,
  isInsideImage,
  placeOnImage,
  type ControlPoint,
  type GeorefErrorCode,
} from './transform';

// Made-up positions in metres around a made-up point in central Stockholm.
const ORIGIN: LatLon = { lat: 59.33, lon: 18.065 };
const base = makeLocalPlane(ORIGIN);
const IMAGE = { width: 3000, height: 2200 };

type Truth = (x: number, y: number) => [number, number];

/**
 * Control points at the given ground offsets (east, north metres from ORIGIN),
 * with pixels from `truth` evaluated in the plane the fit itself uses
 * (centred on the points' centroid), so a matching model recovers it exactly.
 */
function makePoints(offsets: [number, number][], truth: Truth, noise?: () => [number, number]): ControlPoint[] {
  const ll = offsets.map(([x, y]) => base.toLatLon({ x, y }));
  const plane = makeLocalPlane(centroid(ll));
  return ll.map((p) => {
    const m = plane.toPlane(p);
    const [px, py] = truth(m.x, m.y);
    const [nx, ny] = noise ? noise() : [0, 0];
    return { px: px + nx, py: py + ny, lat: p.lat, lon: p.lon };
  });
}

function truthIn(points: ControlPoint[], truth: Truth) {
  const plane = makeLocalPlane(centroid(points));
  return (p: LatLon) => {
    const m = plane.toPlane(p);
    const [px, py] = truth(m.x, m.y);
    return { px, py };
  };
}

/** Deterministic pseudo-random normal noise (LCG + Box-Muller). */
function gaussian(seed: number, sigma: number): () => [number, number] {
  let s = seed;
  const next = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return (s + 0.5) / 4294967296;
  };
  return () => {
    const r = Math.sqrt(-2 * Math.log(next())) * sigma;
    const a = 2 * Math.PI * next();
    return [r * Math.cos(a), r * Math.sin(a)];
  };
}

// A north-up map rotated 12 degrees, 1.6 px per metre, image y downwards.
const ROT = (12 * Math.PI) / 180;
const helmertTruth: Truth = (x, y) => [
  1500 + 1.6 * (Math.cos(ROT) * x + Math.sin(ROT) * y),
  1100 + 1.6 * (Math.sin(ROT) * x - Math.cos(ROT) * y),
];
// Affine with shear and unequal axis scales (a typical old survey).
const affineTruth: Truth = (x, y) => [1400 + 0.9 * x + 0.15 * y, 1000 + 0.05 * x - 1.2 * y];
// Gently curved: affine plus small second-order terms.
const polyTruth: Truth = (x, y) => [
  1500 + 1.1 * x + 0.1 * y + 6e-5 * x * x - 4e-5 * x * y,
  1100 + 0.08 * x - 1.05 * y + 3e-5 * y * y + 5e-5 * x * y,
];

const SPREAD: [number, number][] = [
  [-800, -600],
  [700, -500],
  [650, 700],
  [-750, 650],
  [0, 0],
  [300, -200],
  [-400, 250],
  [100, 600],
  [-200, -500],
  [800, 100],
  [-850, 0],
  [450, 350],
];
const PROBES: LatLon[] = [
  base.toLatLon({ x: 120, y: -340 }),
  base.toLatLon({ x: -600, y: 420 }),
  base.toLatLon({ x: 500, y: 500 }),
];

function expectRefusal(fn: () => unknown, code: GeorefErrorCode) {
  try {
    fn();
  } catch (err) {
    expect(err).toBeInstanceOf(GeorefError);
    expect((err as GeorefError).code).toBe(code);
    return;
  }
  throw new Error(`expected a GeorefError with code ${code}`);
}

describe('fitTransform: exact recovery', () => {
  it('recovers a Helmert transform from two points', () => {
    const pts = makePoints(SPREAD.slice(0, 2), helmertTruth);
    const t = fitTransform(pts);
    expect(t.method).toBe('helmert');
    expect(t.redundancy).toBe(0);
    const truth = truthIn(pts, helmertTruth);
    for (const p of PROBES) {
      const got = t.toPixel(p);
      expect(got.px).toBeCloseTo(truth(p).px, 6);
      expect(got.py).toBeCloseTo(truth(p).py, 6);
    }
    expect(t.metresPerPixel()).toBeCloseTo(1 / 1.6, 9);
  });

  it('recovers a Helmert transform from many points with zero residuals', () => {
    const pts = makePoints(SPREAD, helmertTruth);
    const t = fitTransform(pts, { method: 'helmert' });
    expect(t.redundancy).toBe(2 * SPREAD.length - 4);
    expect(t.rmsPx).toBeLessThan(1e-8);
    expect(t.rmsM).toBeLessThan(1e-8);
  });

  it('recovers an affine transform and inverts it exactly', () => {
    const pts = makePoints(SPREAD.slice(0, 5), affineTruth);
    const t = fitTransform(pts);
    expect(t.method).toBe('affine');
    const truth = truthIn(pts, affineTruth);
    for (const p of PROBES) {
      const got = t.toPixel(p);
      expect(got.px).toBeCloseTo(truth(p).px, 6);
      expect(got.py).toBeCloseTo(truth(p).py, 6);
      const back = t.toLatLon(got);
      expect(back?.lat).toBeCloseTo(p.lat, 10);
      expect(back?.lon).toBeCloseTo(p.lon, 10);
    }
    expect(t.maxPx).toBeLessThan(1e-8);
  });

  it('handles a mirrored image with affine but not with Helmert', () => {
    const mirrored: Truth = (x, y) => [1500 + x, 1100 + y]; // north drawn downwards
    const pts = makePoints(SPREAD.slice(0, 6), mirrored);
    expect(fitTransform(pts, { method: 'affine' }).rmsPx).toBeLessThan(1e-8);
    expect(fitTransform(pts, { method: 'helmert' }).rmsPx).toBeGreaterThan(100);
  });

  it('recovers an exact second-order polynomial', () => {
    const pts = makePoints(SPREAD, polyTruth);
    const t = fitTransform(pts);
    expect(t.method).toBe('polynomial');
    const truth = truthIn(pts, polyTruth);
    for (const p of PROBES) {
      expect(t.toPixel(p).px).toBeCloseTo(truth(p).px, 5);
      expect(t.toPixel(p).py).toBeCloseTo(truth(p).py, 5);
    }
    expect(t.rmsPx).toBeLessThan(1e-6);
  });
});

describe('fitTransform: polynomial with noise', () => {
  const pts = makePoints(SPREAD, polyTruth, gaussian(7, 1.5));
  const t = fitTransform(pts, { method: 'polynomial' });

  it('reports residuals of the size of the noise', () => {
    expect(t.redundancy).toBe(2 * SPREAD.length - 12);
    expect(t.rmsPx).toBeGreaterThan(0.3);
    expect(t.rmsPx).toBeLessThan(3);
    expect(t.maxPx).toBeGreaterThanOrEqual(t.rmsPx);
  });

  it('predicts inside the points within a few pixels of the truth', () => {
    const truth = truthIn(pts, polyTruth);
    for (const p of PROBES) {
      const got = t.toPixel(p);
      expect(Math.hypot(got.px - truth(p).px, got.py - truth(p).py)).toBeLessThan(5);
    }
  });

  it('has an inverse consistent with its forward', () => {
    for (const p of PROBES) {
      const px = t.toPixel(p);
      const back = t.toLatLon(px);
      expect(back).not.toBeNull();
      const again = t.toPixel(back as LatLon);
      expect(Math.hypot(again.px - px.px, again.py - px.py)).toBeLessThan(1e-6);
    }
  });

  it('beats affine on curved data', () => {
    const affine = fitTransform(pts, { method: 'affine' });
    expect(t.rmsPx).toBeLessThan(affine.rmsPx);
  });
});

describe('residuals and RMS', () => {
  // A 1 km square at 2 m per pixel, one corner's pixel moved 4 px east.
  // An affine fit spreads that as a 1 px twist on all four corners; in metres
  // that is about 2 m (1 px at the fitted, slightly stretched x scale).
  const square: [number, number][] = [
    [-500, -500],
    [500, -500],
    [500, 500],
    [-500, 500],
  ];
  const pts = makePoints(square, (x, y) => [1500 + x / 2, 1100 - y / 2]);
  (pts[0] as ControlPoint).px += 4;
  const t = fitTransform(pts, { method: 'affine' });

  it('gives each point its residual in pixels and metres', () => {
    expect(t.residuals).toHaveLength(4);
    for (const r of t.residuals) {
      expect(r.px).toBeCloseTo(1, 9);
      expect(r.m).toBeCloseTo(2, 1);
      expect(Math.abs(r.dpy)).toBeLessThan(1e-9);
    }
    expect((t.residuals[0] as { dpx: number }).dpx).toBeCloseTo(-1, 9);
    expect((t.residuals[1] as { dpx: number }).dpx).toBeCloseTo(1, 9);
  });

  it('summarises them as RMS and max', () => {
    expect(t.rmsPx).toBeCloseTo(1, 9);
    expect(t.rmsM).toBeCloseTo(2, 1);
    expect(t.maxPx).toBeCloseTo(1, 9);
    expect(t.maxM).toBeCloseTo(2, 1);
    expect(t.redundancy).toBe(2);
    expect(t.metresPerPixel()).toBeCloseTo(2, 1);
  });
});

describe('inside or outside the image', () => {
  it('checks bounds, edges included, with an optional margin', () => {
    expect(isInsideImage({ px: 0, py: 0 }, IMAGE)).toBe(true);
    expect(isInsideImage({ px: 3000, py: 2200 }, IMAGE)).toBe(true);
    expect(isInsideImage({ px: -0.1, py: 10 }, IMAGE)).toBe(false);
    expect(isInsideImage({ px: 10, py: 2200.1 }, IMAGE)).toBe(false);
    expect(isInsideImage({ px: 10, py: 10 }, IMAGE, 20)).toBe(false);
    expect(isInsideImage({ px: Number.NaN, py: 10 }, IMAGE)).toBe(false);
  });

  it('places a nearby position on the map and a far one off it', () => {
    const t = fitTransform(makePoints(SPREAD.slice(0, 4), affineTruth));
    expect(placeOnImage(t, base.toLatLon({ x: 100, y: 100 }), IMAGE).inside).toBe(true);
    const far = placeOnImage(t, base.toLatLon({ x: 9000, y: -7000 }), IMAGE);
    expect(far.inside).toBe(false);
    expect(Number.isFinite(far.px)).toBe(true);
  });
});

describe('method choice', () => {
  it('picks by point count', () => {
    expect(chooseMethod(2)).toBe('helmert');
    expect(chooseMethod(3)).toBe('affine');
    expect(chooseMethod(7)).toBe('affine');
    expect(chooseMethod(8)).toBe('polynomial');
  });

  it('allows an override', () => {
    const pts = makePoints(SPREAD, affineTruth);
    expect(fitTransform(pts, { method: 'helmert' }).method).toBe('helmert');
    expect(fitTransform(pts, { method: 'affine' }).method).toBe('affine');
    expect(fitTransform(pts.slice(0, 6), { method: 'polynomial' }).method).toBe('polynomial');
  });
});

describe('degenerate input', () => {
  it('refuses too few points', () => {
    const pts = makePoints(SPREAD, affineTruth);
    expectRefusal(() => fitTransform([]), 'too-few-points');
    expectRefusal(() => fitTransform(pts.slice(0, 1)), 'too-few-points');
    expectRefusal(() => fitTransform(pts.slice(0, 2), { method: 'affine' }), 'too-few-points');
    expectRefusal(() => fitTransform(pts.slice(0, 5), { method: 'polynomial' }), 'too-few-points');
  });

  it('refuses collinear points on the ground', () => {
    const line: [number, number][] = [
      [-500, -500],
      [0, 0],
      [400, 400],
      [800, 800.0001],
    ];
    expectRefusal(() => fitTransform(makePoints(line, affineTruth)), 'collinear');
    // Helmert only needs two distinct points, so a line is fine there.
    expect(fitTransform(makePoints(line, helmertTruth), { method: 'helmert' }).rmsPx).toBeLessThan(1e-6);
  });

  it('refuses points that are collinear in the image', () => {
    const pts = makePoints(SPREAD.slice(0, 4), affineTruth).map((p, i) => ({ ...p, px: 100 * i, py: 50 * i }));
    expectRefusal(() => fitTransform(pts), 'collinear');
  });

  it('refuses a duplicated point that leaves too little shape', () => {
    const pts = makePoints(SPREAD.slice(0, 2), affineTruth);
    expectRefusal(() => fitTransform([...pts, { ...(pts[0] as ControlPoint) }]), 'collinear');
  });

  it('refuses coincident positions or pixels', () => {
    const pts = makePoints(SPREAD.slice(0, 2), helmertTruth);
    const p0 = pts[0] as ControlPoint;
    expectRefusal(() => fitTransform([p0, { ...p0, px: p0.px + 50 }]), 'coincident');
    expectRefusal(() => fitTransform([p0, { ...(pts[1] as ControlPoint), px: p0.px, py: p0.py }]), 'coincident');
  });

  it('refuses a polynomial through points on one conic', () => {
    const circle = Array.from({ length: 8 }, (_, i): [number, number] => {
      const a = (i * Math.PI) / 4;
      return [600 * Math.cos(a), 600 * Math.sin(a)];
    });
    expectRefusal(() => fitTransform(makePoints(circle, polyTruth), { method: 'polynomial' }), 'singular');
  });

  it('refuses missing or out-of-range coordinates', () => {
    const pts = makePoints(SPREAD.slice(0, 3), affineTruth);
    expectRefusal(() => fitTransform([...pts, { px: Number.NaN, py: 1, lat: 59.3, lon: 18 }]), 'invalid-input');
    expectRefusal(() => fitTransform([...pts, { px: 1, py: 1, lat: 95, lon: 18 }]), 'invalid-input');
  });
});
