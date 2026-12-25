import { describe, expect, it } from 'vitest';
import type { DailyStory } from '../types';
import { pickStory, storySequence } from './pickStory';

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

describe('storySequence', () => {
  const many = ['d', 'a', 'e', 'b', 'c'].map((id) => story(id, true));
  const day = new Date(2026, 11, 25, 9, 0);

  it("starts with today's story", () => {
    expect(storySequence(many, day, false)[0]?.id).toBe(pickStory(many, day, false)?.id);
  });

  it('continues in the order the following days show the stories', () => {
    const ids = storySequence(many, day, false).map((s) => s.id);
    const days = [0, 1, 2, 3, 4].map((n) => pickStory(many, new Date(2026, 11, 25 + n), false)?.id);
    expect(ids).toEqual(days);
  });

  it('reaches every eligible story exactly once', () => {
    const ids = storySequence(many, day, false).map((s) => s.id);
    expect([...ids].sort()).toEqual(['a', 'b', 'c', 'd', 'e']);
  });

  it('is stable whatever order the files come in', () => {
    const shuffled = [...many].reverse();
    expect(storySequence(shuffled, day, false).map((s) => s.id)).toEqual(storySequence(many, day, false).map((s) => s.id));
  });

  it('leaves out drafts unless asked, and is empty without stories', () => {
    expect(storySequence(stories, day, false).map((s) => s.id)).not.toContain('c');
    expect(storySequence(stories, day, true)).toHaveLength(3);
    expect(storySequence([], day, false)).toEqual([]);
  });
});
