import { useMemo } from 'react';
import { useJson } from '../data/useJson';
import type { DailyStory, MapDetail } from '../types';
import { dailyStories } from './dagens';
import { pickStory, storySequence } from './pickStory';

// Dev builds also show unapproved drafts so Lelle can read them; production shows approved stories only.
const INCLUDE_DRAFTS = import.meta.env.DEV;

// Today's story (Dagens tidsresa), picked once per visit. Shared by the plain card and the premium Home.
export function useDagensStory(): DailyStory | undefined {
  return useMemo(() => pickStory(dailyStories, new Date(), INCLUDE_DRAFTS), []);
}

// Every story, today's first and then in the order the coming days show them (the premium Home slideshow).
export function useDagensSequence(): DailyStory[] {
  return useMemo(() => storySequence(dailyStories, new Date(), INCLUDE_DRAFTS), []);
}

// Every story has its own detail file, data/dagens/<itemId>.json (build-data.mjs), whatever the post type.
export function useDagensItem(story: DailyStory) {
  return useJson<MapDetail>(`dagens/${story.itemId}.json`);
}
