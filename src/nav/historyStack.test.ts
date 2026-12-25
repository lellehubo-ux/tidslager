import { describe, expect, it, vi } from 'vitest';
import { canStepBack, goBack, land, normalize, replaceCurrent, replaceRoute, trackHistory, type Tracked } from './historyStack';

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

describe('replaceCurrent', () => {
  it('keeps the index and swaps the path, so Back after stepping still returns to the list', () => {
    let t = land(start, undefined, '#/');
    t = land(t, undefined, '#/da-och-nu/tidslinje/sodermalm/1890');
    t = land(t, undefined, '#/da-och-nu/tidslinje/sodermalm/1890/11');
    t = replaceCurrent(t, '/da-och-nu/tidslinje/sodermalm/1890/12');
    t = replaceCurrent(t, '/da-och-nu/tidslinje/sodermalm/1890/13');
    expect(t).toEqual({ paths: ['', 'da-och-nu/tidslinje/sodermalm/1890', 'da-och-nu/tidslinje/sodermalm/1890/13'], idx: 2 });
    expect(canStepBack(t, '/da-och-nu/tidslinje/sodermalm/1890')).toBe(true);
  });

  it('starts a mirror when nothing is tracked yet', () => {
    expect(replaceCurrent(start, '#/a/b/')).toEqual({ paths: ['a/b'], idx: 0 });
  });

  it('leaves the forward part alone', () => {
    let t = land(start, undefined, '#/a');
    t = land(t, undefined, '#/a/1');
    t = land(t, 0, '#/a');
    expect(replaceCurrent(t, '/a/2')).toEqual({ paths: ['a/2', 'a/1'], idx: 0 });
  });
});

// A small stand-in for the browser: hash, history.state with replaceState, sessionStorage and event listeners.
function fakeWindow(hash: string) {
  const listeners: (() => void)[] = [];
  const store = new Map<string, string>();
  const win = {
    location: { hash },
    history: {
      state: null as unknown,
      scrollRestoration: 'auto',
      back: vi.fn(),
      replaceState(state: unknown, _title: string, url?: string) {
        this.state = state;
        if (url) win.location.hash = url;
      },
    },
    sessionStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) },
    addEventListener: (_type: string, listener: () => void) => void listeners.push(listener),
    dispatchEvent: () => {
      for (const listener of listeners) listener();
      return true;
    },
    /** A link click: a new entry without state, then hashchange. */
    follow(to: string) {
      win.history.state = null;
      win.location.hash = to;
      win.dispatchEvent();
    },
    store,
  };
  return win;
}

describe('replaceRoute', () => {
  it('replaces the entry in place, keeps its index and tells the route listeners', () => {
    const win = fakeWindow('#/da-och-nu/tidslinje/sodermalm/1890');
    Object.assign(globalThis, { window: win });
    try {
      trackHistory();
      win.follow('#/da-och-nu/tidslinje/sodermalm/1890/11');
      expect(win.history.state).toEqual({ tidslagerIdx: 1 });

      const heard = vi.fn();
      win.addEventListener('hashchange', heard);
      replaceRoute('/da-och-nu/tidslinje/sodermalm/1890/12');
      replaceRoute('/da-och-nu/tidslinje/sodermalm/1890/13');

      expect(win.location.hash).toBe('#/da-och-nu/tidslinje/sodermalm/1890/13');
      expect(win.history.state).toEqual({ tidslagerIdx: 1 });
      expect(heard).toHaveBeenCalledTimes(2);
      expect(JSON.parse(win.store.get('tidslager-history')!)).toEqual({
        paths: ['da-och-nu/tidslinje/sodermalm/1890', 'da-och-nu/tidslinje/sodermalm/1890/13'],
        idx: 1,
      });

      // Back steps back one entry to the list instead of through every picture.
      goBack('/da-och-nu/tidslinje/sodermalm/1890');
      expect(win.history.back).toHaveBeenCalledTimes(1);
    } finally {
      delete (globalThis as { window?: unknown }).window;
    }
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
