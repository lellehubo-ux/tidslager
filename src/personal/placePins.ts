// Kartprickar in Mitt Stockholm: catalogue maps whose Stockholmskällan pin lies near an own place.
// Pure and on the device only: the place's position is compared here and goes nowhere else.
import { FAR_M, NEAR_M, nearbyMaps } from '../har/nearby';
import type { ListItem, MyPlace } from '../types';

export const PLACE_PIN_LIMIT = 12;

export type PlacePins =
  | { status: 'no-position' }
  | { status: 'none'; radius: number }
  | { status: 'found'; radius: number; wider: boolean; maps: ListItem[] };

// The place's own position, when the import file gave both lat and lon.
export function placePosition(place: Pick<MyPlace, 'lat' | 'lon'>): { lat: number; lon: number } | undefined {
  if (typeof place.lat !== 'number' || typeof place.lon !== 'number') return undefined;
  if (!Number.isFinite(place.lat) || !Number.isFinite(place.lon)) return undefined;
  return { lat: place.lat, lon: place.lon };
}

// Maps marked within NEAR_M, otherwise within FAR_M, nearest first. Only the maps are returned, never
// the distances: the pins are approximate, and a metre figure would read as an exact position.
export function pinsNearPlace(maps: readonly ListItem[], place: Pick<MyPlace, 'lat' | 'lon'>): PlacePins {
  const position = placePosition(place);
  if (!position) return { status: 'no-position' };
  const near = nearbyMaps(maps, position, NEAR_M, PLACE_PIN_LIMIT);
  const wider = near.length === 0;
  const found = wider ? nearbyMaps(maps, position, FAR_M, PLACE_PIN_LIMIT) : near;
  if (found.length === 0) return { status: 'none', radius: FAR_M };
  return { status: 'found', radius: wider ? FAR_M : NEAR_M, wider, maps: found.map(({ item }) => item) };
}
