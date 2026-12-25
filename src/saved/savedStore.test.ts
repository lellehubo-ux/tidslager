import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { isSaved, save, unsave } from './savedStore';

// Minimal browser stand-in: the tests run in Node without a DOM library.
const memory = new Map<string, string>();
Object.assign(globalThis, {
  window: Object.assign(new EventTarget(), {
    localStorage: {
      getItem: (k: string) => memory.get(k) ?? null,
      setItem: (k: string, v: string) => void memory.set(k, v),
      clear: () => memory.clear(),
    },
  }),
});

const item = (id: number, path = `/arkivet/kartboken/${id}`) => ({ id, title: `Karta ${id}`, year: '1855', thumb: '', path });
const stored = () => JSON.parse(window.localStorage.getItem('tidslager.sparat') ?? '[]') as { id: number; path: string }[];

describe('savedStore', () => {
  beforeEach(() => window.localStorage.clear());
  // The stand-in is per test file in Vitest, but removing it keeps a later shared run clean.
  afterAll(() => {
    delete (globalThis as { window?: unknown }).window;
  });

  it('saves newest first and moves a re-saved item to the top', () => {
    save(item(1));
    save(item(2));
    save(item(1, '/da-och-nu/tidslinje/city/1850/1'));
    expect(stored().map((s) => s.id)).toEqual([1, 2]);
    expect(stored()[0]?.path).toBe('/da-och-nu/tidslinje/city/1850/1');
  });

  it('removes an item', () => {
    save(item(1));
    save(item(2));
    unsave(1);
    expect(stored().map((s) => s.id)).toEqual([2]);
  });

  it('knows whether an item is saved', () => {
    expect(isSaved([{ ...item(3), savedAt: '' }], 3)).toBe(true);
    expect(isSaved([], 3)).toBe(false);
  });
});
