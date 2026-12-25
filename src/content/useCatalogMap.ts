import { useJson } from '../data/useJson';
import type { ListItem } from '../types';

// One public map from kartor.json (precached by the service worker), for decorative pictures that still carry
// their credit: cards, empty states and the intro. Undefined while loading or when the id is missing.
export function useCatalogMap(id: number | undefined): ListItem | undefined {
  const { state } = useJson<ListItem[]>('kartor.json');
  if (id === undefined || state.status !== 'ready') return undefined;
  return state.data.find((m) => m.id === id);
}

// All maps, or an empty list while loading.
export function useCatalogMaps(): ListItem[] {
  const { state } = useJson<ListItem[]>('kartor.json');
  return state.status === 'ready' ? state.data : [];
}
