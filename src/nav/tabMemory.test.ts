import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { isTabRoot, rememberRoute, tabHref } from './tabMemory';

function fakeStorage(fail = false): Storage {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => {
      if (fail) throw new Error('blocked');
      return data.get(key) ?? null;
    },
    setItem: (key: string, value: string) => {
      if (fail) throw new Error('blocked');
      data.set(key, value);
    },
  } as Storage;
}

const g = globalThis as unknown as { window?: { sessionStorage: Storage } };

describe('tabMemory', () => {
  beforeEach(() => {
    g.window = { sessionStorage: fakeStorage() };
  });
  afterEach(() => {
    delete g.window;
  });

  it('returns to the last screen of another tab, and to the root of the active tab', () => {
    rememberRoute(['har', 'promenader']);
    expect(tabHref('har', ['arkivet'])).toBe('#/har/promenader');
    expect(tabHref('har', ['har', 'promenader'])).toBe('#/har');
    expect(tabHref('arkivet', ['har'])).toBe('#/arkivet');
  });

  it('never remembers Start', () => {
    rememberRoute([]);
    expect(tabHref('', ['har', 'promenader'])).toBe('#/');
  });

  it('knows the root of each tab', () => {
    expect(isTabRoot('', [])).toBe(true);
    expect(isTabRoot('har', ['har'])).toBe(true);
    expect(isTabRoot('har', ['har', 'promenader'])).toBe(false);
    expect(isTabRoot('', ['har'])).toBe(false);
  });

  it('falls back to the root when storage is blocked', () => {
    g.window = { sessionStorage: fakeStorage(true) };
    expect(() => rememberRoute(['har', 'promenader'])).not.toThrow();
    expect(tabHref('har', ['arkivet'])).toBe('#/har');
  });
});
