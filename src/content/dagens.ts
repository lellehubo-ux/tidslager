import type { DailyStory } from '../types';

// Curated stories are bundled at build time; they are small and change rarely.
const modules = import.meta.glob<DailyStory>('../../content/dagens/*.json', { eager: true, import: 'default' });

export const dailyStories: DailyStory[] = Object.values(modules);
