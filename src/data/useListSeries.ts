import { useEffect, useState } from 'react';
import type { ListItem, PagedList } from '../types';
import { cachedJson, loadJson } from './useJson';

// The files of a paged list: the given ones, or, when only the first is known, the first plus its `pages`.
export function listFiles(files: readonly string[], first: PagedList | undefined): string[] | undefined {
  if (files.length > 1) return [...files];
  if (!first) return undefined;
  return [...files, ...(first.pages ?? [])];
}

// Every item of a paged list in the order the list shows them, or undefined until all files are in memory.
function fromCache(dir: string, files: readonly string[]): ListItem[] | undefined {
  const all = listFiles(files, cachedJson<PagedList>(`${dir}/${files[0]}`));
  if (!all) return undefined;
  const lists = all.map((file) => cachedJson<PagedList>(`${dir}/${file}`));
  if (lists.some((list) => list === undefined)) return undefined;
  return lists.flatMap((list) => list!.items);
}

/**
 * Loads all files of a paged list (a timeline decade, a street album) through the shared cache, for stepping
 * from one opened item to the next. A failed file leaves the series undefined: the item itself still shows.
 */
export function useListSeries(dir: string, files: readonly string[]): ListItem[] | undefined {
  const key = `${dir}|${files.join('|')}`;
  const [items, setItems] = useState(() => fromCache(dir, files));

  useEffect(() => {
    const cached = fromCache(dir, files);
    setItems(cached);
    if (cached) return;
    let gone = false;
    const load = async () => {
      try {
        const first = await loadJson<PagedList>(`${dir}/${files[0]}`);
        const rest = (listFiles(files, first) ?? []).slice(1);
        const others = await Promise.all(rest.map((file) => loadJson<PagedList>(`${dir}/${file}`)));
        if (!gone) setItems([first, ...others].flatMap((list) => list.items));
      } catch (error) {
        if (!gone) console.error('Could not load the series for stepping', (error as Error).name);
      }
    };
    void load();
    return () => {
      gone = true;
    };
    // `key` stands for `dir` and `files`: the array is rebuilt on every render.
  }, [key]);
  return items;
}
