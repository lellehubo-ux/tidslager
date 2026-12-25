import type { DailyStory } from '../types';

const DAY_MS = 24 * 60 * 60 * 1000;

// Whole local days since 1970-01-01. Uses the local calendar date so the story changes at local midnight.
export function dayNumber(date: Date): number {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS);
}

// Every story in the order the days show them: today's first, then tomorrow's, and so on round the list, so the
// slideshow on Home reaches every story once. Unapproved stories are included only when `includeDrafts` is set
// (dev builds), because Lelle approves every text before it can be shown (hard rule 1).
export function storySequence(stories: DailyStory[], date: Date, includeDrafts: boolean): DailyStory[] {
  const eligible = stories
    .filter((story) => includeDrafts || story.approved)
    .sort((a, b) => a.id.localeCompare(b.id));
  const start = eligible.length === 0 ? 0 : dayNumber(date) % eligible.length;
  return [...eligible.slice(start), ...eligible.slice(0, start)];
}

// One story per day, rotating through the list.
export function pickStory(stories: DailyStory[], date: Date, includeDrafts: boolean): DailyStory | undefined {
  return storySequence(stories, date, includeDrafts)[0];
}

/**
 * Every story in a fresh random order for each visit (the premium Home slideshow, Lelle 2026-12-25). Stories that
 * opened the slideshow on recent visits go last, so the first picture differs from one visit to the next.
 * `random` returns [0, 1) like Math.random; tests pass a fixed one.
 */
export function shuffledSequence(
  stories: DailyStory[],
  includeDrafts: boolean,
  random: () => number,
  recent: readonly string[] = [],
): DailyStory[] {
  const eligible = stories.filter((story) => includeDrafts || story.approved);
  for (let at = eligible.length - 1; at > 0; at -= 1) {
    const other = Math.floor(random() * (at + 1));
    [eligible[at], eligible[other]] = [eligible[other]!, eligible[at]!];
  }
  const seen = new Set(recent);
  return [...eligible.filter((story) => !seen.has(story.id)), ...eligible.filter((story) => seen.has(story.id))];
}

/** How many recent first stories to remember: a third of the list, so the rest still varies freely. */
export const recentLimit = (count: number): number => Math.floor(count / 3);

/** The remembered first stories after a visit that opened with `first`, newest first. */
export function rememberFirst(recent: readonly string[], first: string | undefined, limit: number): string[] {
  if (!first || limit <= 0) return [];
  return [first, ...recent.filter((id) => id !== first)].slice(0, limit);
}
