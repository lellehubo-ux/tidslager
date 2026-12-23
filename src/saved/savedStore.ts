// Sparat: items the user has saved, kept only in this browser's localStorage (never synced, sent or logged).
import { useSyncExternalStore } from 'react';

export interface SavedItem {
  id: number;
  title: string;
  year: string;
  thumb: string;
  /** The route the item was saved from, so it opens in the same view (e.g. "/arkivet/kartboken/92"). */
  path: string;
  savedAt: string;
}

const KEY = 'tidslager.sparat';
const CHANGE = 'tidslager-sparat-change';
const EMPTY: SavedItem[] = [];

let cachedRaw: string | null = null;
let cachedList: SavedItem[] = EMPTY;

function read(): SavedItem[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    return EMPTY; // storage blocked (private mode, policy): saving simply does not persist
  }
  if (raw === cachedRaw) return cachedList;
  cachedRaw = raw;
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    cachedList = Array.isArray(parsed) ? parsed.filter(isSavedItem) : EMPTY;
  } catch {
    cachedList = EMPTY;
  }
  return cachedList;
}

/** False when the browser refused to store (private mode, full storage, policy). */
function write(list: SavedItem[]): boolean {
  let ok = true;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(list));
  } catch (error) {
    console.error('Could not save', (error as Error).name);
    ok = false;
  }
  window.dispatchEvent(new Event(CHANGE));
  return ok;
}

function isSavedItem(value: unknown): value is SavedItem {
  const v = value as SavedItem;
  return typeof v === 'object' && v !== null && typeof v.id === 'number' && typeof v.path === 'string' && typeof v.title === 'string';
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener(CHANGE, onChange);
  window.addEventListener('storage', onChange); // another tab
  return () => {
    window.removeEventListener(CHANGE, onChange);
    window.removeEventListener('storage', onChange);
  };
}

export function useSaved(): SavedItem[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function isSaved(list: readonly SavedItem[], id: number): boolean {
  return list.some((s) => s.id === id);
}

/** Newest first; saving an item again moves it to the top with the new path. */
export function save(item: Omit<SavedItem, 'savedAt'>): boolean {
  return write([{ ...item, savedAt: new Date().toISOString() }, ...read().filter((s) => s.id !== item.id)]);
}

export function unsave(id: number): boolean {
  return write(read().filter((s) => s.id !== id));
}
