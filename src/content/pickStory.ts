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
