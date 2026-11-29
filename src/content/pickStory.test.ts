import { describe, expect, it } from 'vitest';
import type { DailyStory } from '../types';
import { pickStory } from './pickStory';

const story = (id: string, approved: boolean): DailyStory => ({
  id,
  itemId: 1,
  text: 'Text',
  sourceUrls: [],
  approved,
});

const stories = [story('b', true), story('a', true), story('c', false)];

describe('pickStory', () => {
  it('returns nothing when no story is approved and drafts are off', () => {
    expect(pickStory([story('c', false)], new Date(2026, 10, 28), false)).toBeUndefined();
  });

  it('ignores drafts unless asked', () => {
    const ids = [28, 29, 30].map((day) => pickStory(stories, new Date(2026, 10, day), false)?.id);
    expect(ids).not.toContain('c');
  });

  it('includes drafts in dev', () => {
    const ids = [26, 27, 28].map((day) => pickStory(stories, new Date(2026, 10, day), true)?.id);
    expect(new Set(ids)).toEqual(new Set(['a', 'b', 'c']));
  });

  it('gives the same story all day and a new one the next day', () => {
    const morning = pickStory(stories, new Date(2026, 10, 28, 6, 0), false);
    const evening = pickStory(stories, new Date(2026, 10, 28, 23, 30), false);
    const next = pickStory(stories, new Date(2026, 10, 29, 6, 0), false);
    expect(morning?.id).toBe(evening?.id);
    expect(next?.id).not.toBe(morning?.id);
  });
});
