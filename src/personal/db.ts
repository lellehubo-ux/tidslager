// IndexedDB storage for the private import (SPEC §6). Everything stays on the device: no network, no logging of
// content. Errors are reported by name only, since some browser messages quote the data that failed.
import type { FamilyFile, MyPlaces } from '../types';

const DB_NAME = 'tidslager-privat';
const VERSION = 1;
const DATA = 'data';
const ATTACHMENTS = 'bilagor';

interface DataKeys {
  family: FamilyFile;
  places: MyPlaces;
}

let opening: Promise<IDBDatabase> | undefined;

function open(): Promise<IDBDatabase> {
  opening ??= new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('IndexedDB unavailable'));
    const request = indexedDB.open(DB_NAME, VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(DATA)) db.createObjectStore(DATA);
      if (!db.objectStoreNames.contains(ATTACHMENTS)) db.createObjectStore(ATTACHMENTS);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  }).catch((error: unknown) => {
    opening = undefined;
    throw error;
  });
  return opening;
}

// Runs one request in its own transaction and waits until the transaction is done (writes are then durable).
async function run<T>(store: string, mode: IDBTransactionMode, make: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(store, mode);
    const request = make(tx.objectStore(store));
    tx.oncomplete = () => resolve(request.result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export const saveData = <K extends keyof DataKeys>(key: K, value: DataKeys[K]) =>
  run(DATA, 'readwrite', (s) => s.put(value, key)).then(() => undefined);

export const loadData = <K extends keyof DataKeys>(key: K) =>
  run(DATA, 'readonly', (s) => s.get(key) as IDBRequest<DataKeys[K] | undefined>);

export const saveAttachment = (name: string, blob: Blob) =>
  run(ATTACHMENTS, 'readwrite', (s) => s.put(blob, name)).then(() => undefined);

export const loadAttachment = (name: string) =>
  run(ATTACHMENTS, 'readonly', (s) => s.get(name) as IDBRequest<Blob | undefined>);

export const attachmentNames = () =>
  run(ATTACHMENTS, 'readonly', (s) => s.getAllKeys()).then((keys) => keys.map(String));

// Deletes the whole database. The open connection is closed first, otherwise the deletion waits for it.
export async function deleteDatabase(): Promise<void> {
  if (opening) {
    try {
      (await opening).close();
    } catch {
      // A connection that never opened has nothing to close.
    }
    opening = undefined;
  }
  await new Promise<void>((resolve, reject) => {
    const request = indexedDB.deleteDatabase(DB_NAME);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Blocked'));
  });
}

// Asks the browser to keep the data when space runs low (GRIND 3), and reports whether it will.
export async function persistStorage(): Promise<boolean | undefined> {
  if (!navigator.storage?.persist) return undefined;
  try {
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}

export async function isPersisted(): Promise<boolean | undefined> {
  if (!navigator.storage?.persisted) return undefined;
  try {
    return await navigator.storage.persisted();
  } catch {
    return false;
  }
}

// Safe to log: the kind of error, never its message.
export const errorName = (error: unknown): string => (error instanceof Error ? error.name : 'Error');
