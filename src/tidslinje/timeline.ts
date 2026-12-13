import { t } from '../i18n/t';
import type { AreaIndex, ListItem } from '../types';

// Posts without a parsable year sit in this decade (see AreaIndex). It always comes last.
export const UNKNOWN_DECADE = 'okand';

export const TIDSLINJE_PATH = '/da-och-nu/tidslinje';

export type DecadeEntry = AreaIndex['decades'][number];

// "1880-talet", or "Utan årtal" for posts without a year.
export function decadeLabel(decade: string): string {
  return decade === UNKNOWN_DECADE ? t('tidslinje.decade.unknown') : t('tidslinje.decade', { decade });
}

export function findDecade(index: AreaIndex, decade: string): DecadeEntry | undefined {
  return index.decades.find((entry) => entry.decade === decade);
}

// The decades before and after, in the order of the index (oldest first, "okand" last).
export function neighbours(index: AreaIndex, decade: string): { prev?: string; next?: string } {
  const at = index.decades.findIndex((entry) => entry.decade === decade);
  if (at === -1) return {};
  return { prev: index.decades[at - 1]?.decade, next: index.decades[at + 1]?.decade };
}

// Rows shown per step behind "Visa fler" (BESLUT 2026-12-13): short lists for the enkel user.
export const ROWS_PER_STEP = 60;

// How many rows to show: the remembered number, at least one step and never more than the decade has.
export function rowsToShow(remembered: number | undefined, total: number): number {
  return Math.min(Math.max(remembered ?? ROWS_PER_STEP, ROWS_PER_STEP), total);
}

export function findItem(items: ListItem[], id: number): ListItem | undefined {
  return items.find((item) => item.id === id);
}

// Maps open in the map view (zoom, maker, original); other types open in the simple item view.
export const isMap = (item: Pick<ListItem, 'type'>): boolean => item.type === 'Karta';
