import type { ItemText, TextBucket } from '../types';

// Must match TEXT_BUCKET_SIZE in scripts/lib/texts.mjs (textStore.test.ts checks it).
export const TEXT_BUCKET_SIZE = 500;

/** Catalogue path of the bucket that holds an id's text. */
export const textPath = (id: number) => `texter/${Math.floor(id / TEXT_BUCKET_SIZE)}.json`;

/** The id's entry, or null when the bucket has none. */
export function textFor(bucket: TextBucket, id: number): ItemText | null {
  const key = String(id);
  return (Object.hasOwn(bucket, key) ? bucket[key] : undefined) ?? null;
}

/** Source text split into paragraphs on line breaks; the words themselves are left as they are (hard rule 1). */
export function paragraphs(text: string): string[] {
  return text.split(/\r?\n+/).map((line) => line.trim()).filter(Boolean);
}
