import type { DailyStory } from '../types';

const DAY_MS = 24 * 60 * 60 * 1000;

// Whole local days since 1970-01-01. Uses the local calendar date so the story changes at local midnight.
export function dayNumber(date: Date): number {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS);
}

// One story per day, rotating through the list. Unapproved stories are shown only when `includeDrafts` is set
// (dev builds), because Lelle approves every text before it can be shown (hard rule 1).
export function pickStory(stories: DailyStory[], date: Date, includeDrafts: boolean): DailyStory | undefined {
  const eligible = stories
    .filter((story) => includeDrafts || story.approved)
    .sort((a, b) => a.id.localeCompare(b.id));
  if (eligible.length === 0) return undefined;
  return eligible[dayNumber(date) % eligible.length];
}
