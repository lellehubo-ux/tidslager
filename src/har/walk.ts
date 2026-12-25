// Pure helpers for Promenader (WalkView): the walk's length and which numbered stop a tap on the map hit.
import { distanceM } from './nearby';

type LatLon = { lat: number; lon: number };

/**
 * Length along the stops in walking order, straight lines between them, in km with one decimal.
 * Null when it cannot be computed from the data: fewer than two stops, a stop outside the fitted map,
 * or a length that rounds to 0 km (then only the number of stops is shown).
 */
export function walkLengthKm(points: Array<LatLon | null>): number | null {
  if (points.length < 2 || points.some((p) => p === null)) return null;
  let metres = 0;
  for (let i = 1; i < points.length; i++) metres += distanceM(points[i - 1]!, points[i]!);
  const km = Math.round(metres / 100) / 10;
  return km > 0 ? km : null;
}

/**
 * Index of the stop nearest to a tap at (px, py) in image pixels, or null when no stop lies within
 * `maxDistPx` image pixels. The caller converts its touch radius on screen into image pixels.
 */
export function nearestStop(stops: Array<{ px: number; py: number }>, px: number, py: number, maxDistPx: number): number | null {
  let best: number | null = null;
  let bestDist = maxDistPx;
  stops.forEach((s, i) => {
    const d = Math.hypot(s.px - px, s.py - py);
    if (d <= bestDist) {
      best = i;
      bestDist = d;
    }
  });
  return best;
}
