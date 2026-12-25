import { pathFor } from '../nav/routes';
import { isMap } from '../tidslinje/timeline';
import type { ListItem, Profile } from '../types';

// Where a saved item opens from Sparat (BESLUT 2026-12-25). A map always opens on its own page in Kartboken,
// so a map saved from Tona or Försvunnet opens the map, not the pair or the place. Photos have no page of
// their own outside the view they were found in, so they keep the route they were saved from.
export function savedPath(profile: Profile, item: Pick<ListItem, 'id' | 'type'>, route: readonly string[]): string {
  const kartboken = pathFor(profile, 'kartboken');
  if (isMap(item) && kartboken) return `${kartboken}/${item.id}`;
  return `/${route.join('/')}`;
}
