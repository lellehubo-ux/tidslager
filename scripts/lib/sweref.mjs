// SWEREF 99 18 00 (EPSG:3011) <-> WGS84, Gauss-Krüger on GRS80 with Lantmäteriet's series.
// Stockholmskällan's map pins use this grid with X = northing and Y = easting.

const A = 6378137;
const F = 1 / 298.257222101;
const LON0 = 18;
const K0 = 1;
const FN = 0;
const FE = 150000;

const E2 = F * (2 - F);
const N = F / (2 - F);
const A_ROOF = (A / (1 + N)) * (1 + N ** 2 / 4 + N ** 4 / 64);
const RAD = Math.PI / 180;

/** Northing/easting in EPSG:3011 to { lat, lon } in degrees. */
export function swerefToWgs84(northing, easting) {
  const d1 = N / 2 - (2 * N ** 2) / 3 + (37 * N ** 3) / 96 - N ** 4 / 360;
  const d2 = N ** 2 / 48 + N ** 3 / 15 - (437 * N ** 4) / 1440;
  const d3 = (17 * N ** 3) / 480 - (37 * N ** 4) / 840;
  const d4 = (4397 * N ** 4) / 161280;
  const aStar = E2 + E2 ** 2 + E2 ** 3 + E2 ** 4;
  const bStar = -(7 * E2 ** 2 + 17 * E2 ** 3 + 30 * E2 ** 4) / 6;
  const cStar = (224 * E2 ** 3 + 889 * E2 ** 4) / 120;
  const dStar = -(4279 * E2 ** 4) / 1260;

  const xi = (northing - FN) / (K0 * A_ROOF);
  const eta = (easting - FE) / (K0 * A_ROOF);
  const xiP = xi - [d1, d2, d3, d4].reduce((s, d, i) => s + d * Math.sin(2 * (i + 1) * xi) * Math.cosh(2 * (i + 1) * eta), 0);
  const etaP = eta - [d1, d2, d3, d4].reduce((s, d, i) => s + d * Math.cos(2 * (i + 1) * xi) * Math.sinh(2 * (i + 1) * eta), 0);
  const phiStar = Math.asin(Math.sin(xiP) / Math.cosh(etaP));
  const dLambda = Math.atan(Math.sinh(etaP) / Math.cos(xiP));
  const s2 = Math.sin(phiStar) ** 2;
  const lat = phiStar + Math.sin(phiStar) * Math.cos(phiStar) * (aStar + bStar * s2 + cStar * s2 ** 2 + dStar * s2 ** 3);
  return { lat: lat / RAD, lon: LON0 + dLambda / RAD };
}

/** { lat, lon } in degrees to { northing, easting } in EPSG:3011 (used to test the inverse). */
export function wgs84ToSweref(lat, lon) {
  const b1 = N / 2 - (2 * N ** 2) / 3 + (5 * N ** 3) / 16 + (41 * N ** 4) / 180;
  const b2 = (13 * N ** 2) / 48 - (3 * N ** 3) / 5 + (557 * N ** 4) / 1440;
  const b3 = (61 * N ** 3) / 240 - (103 * N ** 4) / 140;
  const b4 = (49561 * N ** 4) / 161280;
  const a1 = E2;
  const a2 = (5 * E2 ** 2 - E2 ** 3) / 6;
  const a3 = (104 * E2 ** 3 - 45 * E2 ** 4) / 120;
  const a4 = (1237 * E2 ** 4) / 1260;

  const phi = lat * RAD;
  const s2 = Math.sin(phi) ** 2;
  const phiStar = phi - Math.sin(phi) * Math.cos(phi) * (a1 + a2 * s2 + a3 * s2 ** 2 + a4 * s2 ** 3);
  const dLambda = (lon - LON0) * RAD;
  const xiP = Math.atan(Math.tan(phiStar) / Math.cos(dLambda));
  const etaP = Math.atanh(Math.cos(phiStar) * Math.sin(dLambda));
  const sum = (fn) => [b1, b2, b3, b4].reduce((s, b, i) => s + b * fn(2 * (i + 1)), 0);
  const northing = K0 * A_ROOF * (xiP + sum((k) => Math.sin(k * xiP) * Math.cosh(k * etaP))) + FN;
  const easting = K0 * A_ROOF * (etaP + sum((k) => Math.cos(k * xiP) * Math.sinh(k * etaP))) + FE;
  return { northing, easting };
}
