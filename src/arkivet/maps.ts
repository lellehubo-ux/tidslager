import type { ListItem } from '../types';

// Oldest first; maps without a parsable year go last. Ties keep a stable order by id.
export function sortByYear<T extends Pick<ListItem, 'id' | 'year'>>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const ay = a.year.from ?? Number.POSITIVE_INFINITY;
    const by = b.year.from ?? Number.POSITIVE_INFINITY;
    return ay - by || a.id - b.id;
  });
}

export function filterByArea<T extends Pick<ListItem, 'areas'>>(items: T[], area: string | null): T[] {
  return area ? items.filter((item) => item.areas.includes(area)) : items;
}

// Area ids that occur in the list, in the order the catalogue first uses them.
export function areasIn(items: Pick<ListItem, 'areas'>[]): string[] {
  const seen = new Set<string>();
  for (const item of items) for (const area of item.areas) seen.add(area);
  return [...seen];
}

// Year shown large in the list: `tid` verbatim, or the parsed year when `tid` was "-".
export function yearText(item: Pick<ListItem, 'year'>): string {
  if (item.year.label !== '-') return item.year.label;
  return item.year.from === null ? '' : String(item.year.from);
}
