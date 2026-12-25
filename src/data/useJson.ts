import { useEffect, useState } from 'react';

export type JsonState<T> =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; data: T };

// Files already fetched in this visit (also read synchronously through cachedJson). Back to a list then shows it at once instead of "Hämtar" and a jump.
const cache = new Map<string, unknown>();

// Fetches still on their way. Several components asking for the same file (Home asks for kartor.json from five
// places) share one request instead of starting one each.
const inflight = new Map<string, Promise<unknown>>();

export function loadJson<T>(path: string): Promise<T> {
  if (cache.has(path)) return Promise.resolve(cache.get(path) as T);
  let pending = inflight.get(path) as Promise<T> | undefined;
  if (!pending) {
    pending = (async () => {
      try {
        const response = await fetch(`${import.meta.env.BASE_URL}data/${path}`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = (await response.json()) as T;
        cache.set(path, data);
        return data;
      } finally {
        inflight.delete(path);
      }
    })();
    inflight.set(path, pending);
  }
  return pending;
}

function initialState<T>(path: string): JsonState<T> {
  return cache.has(path) ? { status: 'ready', data: cache.get(path) as T } : { status: 'loading' };
}

// Fetches one catalogue file from public/data. `retry` re-runs the fetch after an error.
export function useJson<T>(path: string): { state: JsonState<T>; retry: () => void } {
  const [state, setState] = useState<JsonState<T>>(() => initialState<T>(path));
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (cache.has(path)) {
      setState(initialState<T>(path));
      return;
    }
    setState({ status: 'loading' });
    // The request is shared, so leaving the screen only stops listening; it never cancels it for the others.
    let gone = false;
    const load = async () => {
      try {
        const data = await loadJson<T>(path);
        if (!gone) setState({ status: 'ready', data });
      } catch (error) {
        if (gone) return;
        console.error(`Could not load data/${path}`, error);
        setState({ status: 'error' });
      }
    };
    void load();
    return () => {
      gone = true;
    };
  }, [path, attempt]);

  return { state, retry: () => setAttempt((n) => n + 1) };
}

// Several catalogue files at once (e.g. every control point file for Tona mellan åren). Ready when all are.
export function useJsonMany<T>(paths: readonly string[]): { state: JsonState<T[]>; retry: () => void } {
  const key = paths.join('|');
  const [state, setState] = useState<JsonState<T[]>>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const list = key ? key.split('|') : [];
    const controller = new AbortController();
    const load = async () => {
      try {
        const data = await Promise.all(list.map((path) => loadJson<T>(path)));
        if (!controller.signal.aborted) setState({ status: 'ready', data });
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error('Could not load catalogue files', (error as Error).name);
        setState({ status: 'error' });
      }
    };
    setState({ status: 'loading' });
    void load();
    return () => controller.abort();
  }, [key, attempt]);

  return { state, retry: () => setAttempt((n) => n + 1) };
}

/** The file is already in memory, so a screen can render it in its first pass (scroll restore). */
export function cachedJson<T>(path: string): T | undefined {
  return cache.get(path) as T | undefined;
}
