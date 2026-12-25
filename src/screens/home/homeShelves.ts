import type { ListItem } from '../../types';

// Maps for the "Ur kartboken" carousel on the premium Home (DESIGN-V2 §3.3): the year span of maps that have a
// thumbnail is split into `n` equal buckets, and the oldest map of each non-empty bucket is taken. Deterministic,
// so the shelf looks the same every visit and spreads over the centuries instead of crowding one decade.
export function pickCenturySpread<T extends Pick<ListItem, 'id' | 'year' | 'thumb'>>(items: T[], n: number): T[] {
  const dated = items.filter((item) => item.thumb && item.year.from !== null);
  if (dated.length === 0 || n <= 0) return [];
  const years = dated.map((item) => item.year.from as number);
  const min = Math.min(...years);
  const span = Math.max(...years) - min + 1;
  const buckets: (T | undefined)[] = new Array<T | undefined>(n).fill(undefined);
  for (const item of dated) {
    const year = item.year.from as number;
    const b = Math.min(n - 1, Math.floor(((year - min) / span) * n));
    const held = buckets[b];
    if (!held || year < (held.year.from as number) || (year === held.year.from && item.id < held.id)) buckets[b] = item;
  }
  return buckets.filter((item): item is T => item !== undefined);
}
