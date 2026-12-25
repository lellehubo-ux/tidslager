import { afterEach, describe, expect, it } from 'vitest';
import { hasSeenIntro, markIntroSeen } from './introSeen';

const g = globalThis as unknown as { window?: { localStorage: Pick<Storage, 'getItem' | 'setItem'> } };

function storage(fail: boolean) {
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
  };
}

describe('first-run intro', () => {
  afterEach(() => {
    delete g.window;
  });

  it('is shown once', () => {
    g.window = { localStorage: storage(false) };
    expect(hasSeenIntro()).toBe(false);
    markIntroSeen();
    expect(hasSeenIntro()).toBe(true);
  });

  it('never shows (and never loops) when storage is blocked', () => {
    g.window = { localStorage: storage(true) };
    expect(hasSeenIntro()).toBe(true);
    expect(() => markIntroSeen()).not.toThrow();
  });
});
