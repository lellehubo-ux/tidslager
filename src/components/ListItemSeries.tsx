import { useMemo, type ReactNode } from 'react';
import { loadJson } from '../data/useJson';
import { useListSeries } from '../data/useListSeries';
import { isMap } from '../tidslinje/timeline';
import type { ListItem } from '../types';
import { ItemSeries } from './ItemStepper';

/** Fetches a picture into the browser cache. Thumbnails load without crossOrigin, as CatalogImage shows them. */
export function warmImage(src: string): void {
  const image = new Image();
  image.decoding = 'async';
  image.src = src;
}

// An item opened from a paged list (timeline decade, street album), with steps through the rest of that list in
// the list's own order. `base` is the list's route; items sit at base + '/' + id, as MapRow links them.
export function ListItemSeries({ dir, files, id, base, children }: {
  dir: string;
  files: string[];
  id: number;
  base: string;
  children: ReactNode;
}) {
  const items = useListSeries(dir, files);
  const byId = useMemo(() => new Map((items ?? []).map((item) => [item.id, item] as [number, ListItem])), [items]);
  const ids = useMemo(() => items?.map((item) => item.id), [items]);
  const preload = (to: number) => {
    const item = byId.get(to);
    if (!item) return;
    warmImage(item.thumb);
    // A map shows its own detail file; the large zoom image is left to the map view.
    if (isMap(item)) void loadJson(`kartor/${item.id}.json`).catch(() => undefined);
  };
  return (
    <ItemSeries ids={ids} current={id} hrefFor={(to) => `${base}/${to}`} preload={preload}>
      {children}
    </ItemSeries>
  );
}
