import { useMemo } from 'react';
import { useJson } from '../data/useJson';
import type { DailyStory, MapDetail } from '../types';
import { dailyStories } from './dagens';
import { pickStory, recentLimit, rememberFirst, shuffledSequence } from './pickStory';

// Dev builds also show unapproved drafts so Lelle can read them; production shows approved stories only.
const INCLUDE_DRAFTS = import.meta.env.DEV;

// Today's story (Dagens tidsresa), picked once per visit. Shared by the plain card and the premium Home.
export function useDagensStory(): DailyStory | undefined {
  return useMemo(() => pickStory(dailyStories, new Date(), INCLUDE_DRAFTS), []);
}

// Every story in a new random order on each visit (the premium Home slideshow). The stories that opened recent
// visits are remembered on the device only (a per-viewer convenience; nothing breaks when storage is blocked).
const RECENT_KEY = 'tidslager-dagens-recent';

function readRecent(): string[] {
  try {
    const value = JSON.parse(window.localStorage.getItem(RECENT_KEY) ?? '[]') as unknown;
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

function writeRecent(recent: string[]): void {
  try {
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(recent));
  } catch {
    // Storage blocked: the order is still random, only the first picture may repeat.
  }
}

export function useDagensSequence(): DailyStory[] {
  return useMemo(() => {
    const recent = readRecent();
    const sequence = shuffledSequence(dailyStories, INCLUDE_DRAFTS, Math.random, recent);
    writeRecent(rememberFirst(recent, sequence[0]?.id, recentLimit(sequence.length)));
    return sequence;
  }, []);
}

// Every story has its own detail file, data/dagens/<itemId>.json (build-data.mjs), whatever the post type.
export function useDagensItem(story: DailyStory) {
  return useJson<MapDetail>(`dagens/${story.itemId}.json`);
}
