import type { DailyStory } from '../types';

// Approved stories are bundled at build time; they are small and change rarely.
const approved = import.meta.glob<DailyStory>('../../content/dagens/*.json', { eager: true, import: 'default' });

// Drafts (content/dagens-utkast/) exist only in the dev server. The condition is a build-time constant, so the
// production bundle never contains unapproved text (hard rule 1, Fable GRIND 4 point 9).
const drafts = import.meta.env.DEV
  ? import.meta.glob<DailyStory>('../../content/dagens-utkast/*.json', { eager: true, import: 'default' })
  : {};

export const dailyStories: DailyStory[] = [...Object.values(approved), ...Object.values(drafts)];
