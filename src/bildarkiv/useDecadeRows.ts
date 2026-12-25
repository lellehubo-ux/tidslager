import { useEffect, useState } from 'react';
import { cachedJson, loadJson } from '../data/useJson';
import type { PictureFile, PictureRow } from '../types';
import type { DecadeEntry } from './pictures';

export const DIR = 'bilder';

export interface RowsState {
  /** Rows per decade, set when every file has arrived. */
  rows?: Map<string, PictureRow[]>;
  loaded: number;
  total: number;
  failed: boolean;
  retry: () => void;
}

// Rows already in memory: a screen coming back from a picture renders them in its first pass, so the scroll
// position it restores lands on the same cards.
function fromCache(entries: DecadeEntry[]): Map<string, PictureRow[]> | undefined {
  const rows = new Map<string, PictureRow[]>();
  for (const entry of entries) {
    const files = entry.files.map((file) => cachedJson<PictureFile>(`${DIR}/${file}`));
    if (files.some((file) => file === undefined)) return undefined;
    rows.set(entry.decade, files.flatMap((file) => file!.items));
  }
  return rows;
}

const fileCount = (entries: DecadeEntry[]): number => entries.reduce((sum, entry) => sum + entry.files.length, 0);

// Loads every file of the given decades when `enabled` (a chapter near the screen, or a search over everything).
// The requests are shared with other screens through useJson's cache, and leaving never cancels them.
export function useDecadeRows(entries: DecadeEntry[], enabled: boolean): RowsState {
  const key = entries.map((entry) => entry.decade).join('|');
  const total = fileCount(entries);
  const [rows, setRows] = useState(() => fromCache(entries));
  const [loaded, setLoaded] = useState(() => (rows ? total : 0));
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const cached = fromCache(entries);
    if (cached) {
      setRows(cached);
      setLoaded(fileCount(entries));
      return;
    }
    setRows(undefined);
    if (!enabled) return;
    let gone = false;
    let done = 0;
    setLoaded(0);
    setFailed(false);
    const load = async () => {
      try {
        const files = await Promise.all(
          entries.map((entry) =>
            Promise.all(
              entry.files.map(async (file) => {
                const data = await loadJson<PictureFile>(`${DIR}/${file}`);
                done += 1;
                if (!gone) setLoaded(done);
                return data.items;
              }),
            ),
          ),
        );
        if (!gone) setRows(new Map(entries.map((entry, at) => [entry.decade, ([] as PictureRow[]).concat(...(files[at] ?? []))])));
      } catch (error) {
        if (gone) return;
        console.error('Could not load Bildarkivet files', (error as Error).name);
        setFailed(true);
      }
    };
    void load();
    return () => {
      gone = true;
    };
    // `key` stands for `entries`: the array itself is rebuilt on every render.
  }, [key, enabled, attempt]);

  return { rows, loaded, total, failed, retry: () => setAttempt((n) => n + 1) };
}
