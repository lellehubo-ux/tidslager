import { useEffect, useState } from 'react';
import { cachedJson, loadJson } from '../data/useJson';
import type { ItemText, TextBucket } from '../types';
import { textFor, textPath } from './textStore';

// The source's own description and places for one picture, from its texter/ bucket. undefined while loading,
// null when there is none or the file cannot be fetched (offline): the view then simply shows no text.
export function useItemText(id: number): ItemText | null | undefined {
  const path = textPath(id);
  const [text, setText] = useState<ItemText | null | undefined>(() => fromCache(path, id));

  useEffect(() => {
    const cached = fromCache(path, id);
    setText(cached);
    if (cached !== undefined) return;
    let gone = false;
    const load = async () => {
      try {
        const bucket = await loadJson<TextBucket>(path);
        if (!gone) setText(textFor(bucket, id));
      } catch {
        // A missing or unreachable bucket is not an error the user needs to see.
        if (!gone) setText(null);
      }
    };
    void load();
    return () => {
      gone = true;
    };
  }, [path, id]);

  return text;
}

function fromCache(path: string, id: number): ItemText | null | undefined {
  const bucket = cachedJson<TextBucket>(path);
  return bucket ? textFor(bucket, id) : undefined;
}
