import { describe, expect, it } from 'vitest';
import { canStepBack, land, normalize, trackHistory, type Tracked } from './historyStack';

const start: Tracked = { paths: [], idx: 0 };

describe('historyStack', () => {
  it('treats hash, slashes and bare paths as the same screen', () => {
    expect(normalize('#/arkivet/kartboken/')).toBe('arkivet/kartboken');
    expect(normalize('/')).toBe('');
    expect(normalize('')).toBe('');
  });

  it('steps back after list → map, so the next back gesture leaves the list', () => {
    let t = land(start, undefined, '#/');
    t = land(t, undefined, '#/arkivet/kartboken');
    t = land(t, undefined, '#/arkivet/kartboken/92');
    expect(canStepBack(t, '/arkivet/kartboken')).toBe(true);

    t = land(t, 1, '#/arkivet/kartboken'); // history.back() lands on the entry with index 1
    expect(t.idx).toBe(1);
    expect(canStepBack(t, '/')).toBe(true);
  });

  it('still steps back after a reload, since index and paths are restored', () => {
    let t = land(start, undefined, '#/');
    t = land(t, undefined, '#/mitt-stockholm/slakten');
    t = land(t, undefined, '#/mitt-stockholm/slakten/p1');
    const restored = land(JSON.parse(JSON.stringify(t)) as Tracked, 2, '#/mitt-stockholm/slakten/p1');
    expect(canStepBack(restored, '/mitt-stockholm/slakten')).toBe(true);
  });

  it('falls back to a normal link when the app was opened deep', () => {
    const t = land(start, undefined, '#/arkivet/kartboken/92');
    expect(canStepBack(t, '/arkivet/kartboken')).toBe(false);
  });

  it('treats a new entry to the same screen as two steps ago as new, not as a step back', () => {
    let t = land(start, undefined, '#/arkivet/kartboken/92');
    t = land(t, undefined, '#/arkivet/kartboken'); // Back as a plain link
    t = land(t, undefined, '#/arkivet/kartboken/92'); // opens the map again
    expect(t.idx).toBe(2);
    expect(canStepBack(t, '/arkivet/kartboken')).toBe(true);
  });

  it('treats an index the mirror cannot honour as a fresh start', () => {
    expect(land({ paths: [], idx: 0 }, 3, '#/x')).toEqual({ paths: ['x'], idx: 0 });
  });

  it('drops the forward part when a new entry follows a step back', () => {
    let t = land(start, undefined, '#/');
    t = land(t, undefined, '#/a');
    t = land(t, undefined, '#/a/b');
    t = land(t, 1, '#/a');
    t = land(t, undefined, '#/a/c');
    expect(t.paths).toEqual(['', 'a', 'a/c']);
  });
});

describe('trackHistory', () => {
  it('turns off the browser scroll restoration, so only the screen memory sets the position (Fable GRIND 6)', () => {
    const history = { state: null as unknown, scrollRestoration: 'auto', replaceState(state: unknown) { this.state = state; } };
    const store = new Map<string, string>();
    Object.assign(globalThis, {
      window: {
        history,
        location: { hash: '#/arkivet/kartboken' },
        sessionStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) },
        addEventListener: () => {},
      },
    });
    try {
      trackHistory();
      expect(history.scrollRestoration).toBe('manual');
      expect(history.state).toEqual({ tidslagerIdx: 0 });
    } finally {
      delete (globalThis as { window?: unknown }).window;
    }
  });
});
