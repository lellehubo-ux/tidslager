import { useEffect, useState } from 'react';
import type { FamilyFile, MyPlaces } from '../types';
import { errorName, loadAttachment, loadData } from './db';

export type PrivateState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; family?: FamilyFile; places?: MyPlaces };

// Read once per visit; the import page clears it so the branches show the new data at once.
let loaded: Promise<PrivateState> | undefined;
let latest: PrivateState | undefined;

export function forgetPrivateData(): void {
  loaded = undefined;
  latest = undefined;
}

async function load(): Promise<PrivateState> {
  try {
    const [family, places] = await Promise.all([loadData('family'), loadData('places')]);
    return { status: 'ready', family, places };
  } catch (error) {
    console.error('Could not read the private data:', errorName(error));
    return { status: 'error' };
  }
}

// The imported family and places, from IndexedDB on this device.
export function usePrivateData(): { state: PrivateState; retry: () => void } {
  const [state, setState] = useState<PrivateState>(() => latest ?? { status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    loaded ??= load();
    void loaded.then((result) => {
      if (result.status === 'error') loaded = undefined;
      else latest = result;
      if (active) setState(result);
    });
    return () => {
      active = false;
    };
  }, [attempt]);

  return {
    state,
    retry: () => {
      setState({ status: 'loading' });
      setAttempt((n) => n + 1);
    },
  };
}

export type AttachmentState = { status: 'loading' } | { status: 'missing' } | { status: 'ready'; url: string; type: string };

// An attachment as an object URL, released when the screen closes.
export function useAttachment(name: string): AttachmentState {
  const [state, setState] = useState<AttachmentState>({ status: 'loading' });

  useEffect(() => {
    let url: string | undefined;
    let active = true;
    const read = async () => {
      try {
        const blob = await loadAttachment(name);
        if (!active) return;
        if (!blob) return setState({ status: 'missing' });
        url = URL.createObjectURL(blob);
        setState({ status: 'ready', url, type: blob.type });
      } catch (error) {
        console.error('Could not read an attachment:', errorName(error));
        if (active) setState({ status: 'missing' });
      }
    };
    void read();
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [name]);

  return state;
}
