// Maps whose Stockholmskällan pin lies near a position (På väg förbi). Pure, no network: the pins are in the catalogue.
import type { ListItem } from '../types';

export interface NearbyMap {
  item: ListItem;
  /** Distance to the item's nearest pin, rounded to 10 m. */
  metres: number;
}

/** The near and wider radius for pins (På väg förbi and Mitt Stockholm, BESLUT 2026-12-23). */
export const NEAR_M = 250;
export const FAR_M = 1000;

const EARTH_RADIUS_M = 6_371_000;

/** Ground distance in metres (equirectangular, accurate to well under a metre at city scale). */
export function distanceM(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const rad = Math.PI / 180;
  const x = (b.lon - a.lon) * rad * Math.cos(((a.lat + b.lat) / 2) * rad);
  const y = (b.lat - a.lat) * rad;
  return Math.hypot(x, y) * EARTH_RADIUS_M;
}

/** Maps with a pin within `radiusM`, nearest first, at most `limit`. */
export function nearbyMaps(
  items: readonly ListItem[],
  position: { lat: number; lon: number },
  radiusM: number,
  limit = 30,
): NearbyMap[] {
  const found: NearbyMap[] = [];
  for (const item of items) {
    if (!item.pins?.length) continue;
    const nearest = Math.min(...item.pins.map((pin) => distanceM(position, pin)));
    if (nearest <= radiusM) found.push({ item, metres: Math.round(nearest / 10) * 10 });
  }
  return found.sort((a, b) => a.metres - b.metres || a.item.id - b.item.id).slice(0, limit);
}

/**
 * True when `hash` is the branch at `path` or a screen below it. På väg förbi keeps the last position only then
 * (list -> map -> back); any other screen forgets it (SPEC §6). Exact segment match, so a sibling path never counts.
 */
export function staysInBranch(hash: string, path: string): boolean {
  return hash === `#${path}` || hash.startsWith(`#${path}/`);
}
