import { hasMemory, recalled, remember } from '../nav/screenMemory';

// What Bildarkivet keeps for a trip to a picture and back: area, search text (in screenMemory, which also holds the
// scroll position) and how many cards each chapter shows. It lives exactly as long as screenMemory's entry, so a new
// visit starts from the top with "Alla".
export interface GalleryState {
  area: string | null;
  query: string;
  shown: Record<string, number>;
}

const shownByKey = new Map<string, Record<string, number>>();

export function recallGallery(key: string): GalleryState {
  if (!hasMemory(key)) {
    shownByKey.delete(key);
    return { area: null, query: '', shown: {} };
  }
  const memory = recalled(key);
  return { area: memory.area, query: memory.query ?? '', shown: shownByKey.get(key) ?? {} };
}

export function rememberGallery(key: string, state: GalleryState): void {
  remember(key, { area: state.area, query: state.query });
  shownByKey.set(key, state.shown);
}

/** Cards shown first in each chapter, and added per step: divisible by 2, 3, 4 and 6 columns. */
export const FIRST_CARDS = 12;
export const STEP_CARDS = 36;

export const shownIn = (shown: Record<string, number>, chapter: string, count: number): number =>
  Math.min(shown[chapter] ?? FIRST_CARDS, count);
