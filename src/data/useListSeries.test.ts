import { describe, expect, it } from 'vitest';
import { listFiles } from './useListSeries';

describe('listFiles', () => {
  it('uses the files the index lists when there are several', () => {
    expect(listFiles(['1890.json', '1890-2.json'], undefined)).toEqual(['1890.json', '1890-2.json']);
  });

  it('adds the pages of the first file when only it is known', () => {
    expect(listFiles(['1890.json'], { items: [], pages: ['1890-2.json', '1890-3.json'] })).toEqual([
      '1890.json', '1890-2.json', '1890-3.json',
    ]);
    expect(listFiles(['hornsgatan.json'], { items: [] })).toEqual(['hornsgatan.json']);
  });

  it('waits for the first file when it holds the page list', () => {
    expect(listFiles(['1890.json'], undefined)).toBeUndefined();
  });
});
