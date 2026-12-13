import { describe, expect, it } from 'vitest';
import type { DailyStory, MapDetail } from '../types';

// Runs without the raw file: checks the committed content against the committed catalogue.
const stories = Object.values(
  import.meta.glob<DailyStory>('../../content/dagens/*.json', { eager: true, import: 'default' }),
);
const detailFiles = import.meta.glob<MapDetail>('../../public/data/dagens/*.json', { eager: true, import: 'default' });
const detail = (itemId: number): MapDetail | undefined => detailFiles[`../../public/data/dagens/${itemId}.json`];

describe('Dagens tidsresa data files', () => {
  it('has approved stories', () => {
    expect(stories.length).toBeGreaterThan(0);
  });

  it.each(stories.map((story) => [story.id, story] as const))('%s has a detail file with source fields', (_, story) => {
    const item = detail(story.itemId);
    expect(item, `run npm run build:data (missing public/data/dagens/${story.itemId}.json)`).toBeDefined();
    expect(item?.id).toBe(story.itemId);
    expect(item?.licence).toBeTruthy();
    expect(item?.thumb).toMatch(/^https:\/\//);
    expect(item?.sourceUrl).toMatch(/^https:\/\//);
  });
});
