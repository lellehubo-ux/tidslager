// Kartdetektiven: a round is a detail of one map and three years to choose from. Pure and seeded, so a round
// can be tested and the same seed always gives the same round.
import type { ListItem } from '../types';

export interface Round {
  answer: ListItem;
  /** Three maps, one of them the answer, ordered by year. */
  options: ListItem[];
  /** The detail shown, as fractions of the image: centre x, centre y and the zoom factor. */
  focus: { x: number; y: number; zoom: number };
}

/** Small deterministic generator (mulberry32). */
export function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A map dated "1500 till 1980" cannot be guessed fairly; only maps dated within this span are played.
const MAX_DATING_SPAN = 10;

/** Maps that can be played: a zoom image, a year known to within ten years, and not a copy made more than ten years later. */
export function playable(items: readonly ListItem[]): ListItem[] {
  return items.filter(
    (m) =>
      m.zoom &&
      m.year.from !== null &&
      (m.year.to ?? m.year.from) - m.year.from <= MAX_DATING_SPAN &&
      // Only later copies: the 1899 and 1909 sheets have skapad 1862, the year their series began.
      (m.made ?? m.year.from) - m.year.from <= MAX_DATING_SPAN &&
      !m.fullDead,
  );
}

// Wrong answers must be at least this many years away from the answer, so the choice is fair.
const MIN_YEAR_GAP = 15;

export function makeRound(items: readonly ListItem[], seed: number): Round | null {
  const pool = playable(items);
  if (pool.length < 3) return null;
  const next = random(seed);
  const answer = pool[Math.floor(next() * pool.length)] as ListItem;
  const year = answer.year.from as number;
  const others = pool.filter((m) => Math.abs((m.year.from as number) - year) >= MIN_YEAR_GAP);
  const wrong: ListItem[] = [];
  while (wrong.length < 2 && others.length > 0) {
    const [pick] = others.splice(Math.floor(next() * others.length), 1);
    if (pick && wrong.every((w) => Math.abs((w.year.from as number) - (pick.year.from as number)) >= MIN_YEAR_GAP)) wrong.push(pick);
  }
  if (wrong.length < 2) return null;
  const options = [answer, ...wrong].sort((a, b) => (a.year.from as number) - (b.year.from as number));
  // Keep the detail away from the edges, where margins and title cartouches usually sit.
  const focus = { x: 0.3 + next() * 0.4, y: 0.3 + next() * 0.4, zoom: 4 };
  return { answer, options, focus };
}
