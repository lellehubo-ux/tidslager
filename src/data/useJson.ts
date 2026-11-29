import { useEffect, useState } from 'react';

export type JsonState<T> =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; data: T };

// Fetches one catalogue file from public/data. `retry` re-runs the fetch after an error.
export function useJson<T>(path: string): { state: JsonState<T>; retry: () => void } {
  const [state, setState] = useState<JsonState<T>>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setState({ status: 'loading' });
    const controller = new AbortController();
    const load = async () => {
      try {
        const response = await fetch(`${import.meta.env.BASE_URL}data/${path}`, { signal: controller.signal });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        setState({ status: 'ready', data: (await response.json()) as T });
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
