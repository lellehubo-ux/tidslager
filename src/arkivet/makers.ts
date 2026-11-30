import type { ListItem, MapMaker } from '../types';
import { sortByYear } from './maps';

// A person gets an own page from this many maps (SPEC §3).
export const MIN_MAPS_FOR_PAGE = 3;

export function splitMakers(makers: MapMaker[]): {
  people: MapMaker[];
  institutions: MapMaker[];
  others: MapMaker[];
} {
  const byCount = (a: MapMaker, b: MapMaker) => b.mapIds.length - a.mapIds.length || a.name.localeCompare(b.name, 'sv');
  const byName = (a: MapMaker, b: MapMaker) => a.name.localeCompare(b.name, 'sv');
  return {
    people: makers.filter((m) => m.kind === 'person' && m.mapIds.length >= MIN_MAPS_FOR_PAGE).sort(byCount),
    institutions: makers.filter((m) => m.kind === 'institution').sort(byCount),
    // Persons below the page limit: listed by name and count only, no page ("Fler kartmakare").
    others: makers.filter((m) => m.kind === 'person' && m.mapIds.length < MIN_MAPS_FOR_PAGE).sort(byName),
  };
}

// The maker's maps from the catalogue list, oldest first. Ids missing from the list are skipped.
export function mapsOf(maker: Pick<MapMaker, 'mapIds'>, items: ListItem[]): ListItem[] {
  const wanted = new Set(maker.mapIds);
  return sortByYear(items.filter((item) => wanted.has(item.id)));
}
