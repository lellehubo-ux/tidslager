import { useEffect, useState } from 'react';

export type JsonState<T> =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; data: T };

// Files already fetched in this visit. Back to a list then shows it at once instead of "Hämtar" and a jump.
const cache = new Map<string, unknown>();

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
    const controller = new AbortController();
    const load = async () => {
      try {
        const response = await fetch(`${import.meta.env.BASE_URL}data/${path}`, { signal: controller.signal });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = (await response.json()) as T;
        cache.set(path, data);
        setState({ status: 'ready', data });
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error(`Could not load data/${path}`, error);
        setState({ status: 'error' });
      }
    };
    void load();
    return () => controller.abort();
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
        const data = await Promise.all(
          list.map(async (path) => {
            if (cache.has(path)) return cache.get(path) as T;
            const response = await fetch(`${import.meta.env.BASE_URL}data/${path}`, { signal: controller.signal });
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const json = (await response.json()) as T;
            cache.set(path, json);
            return json;
          }),
        );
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
