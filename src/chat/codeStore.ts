// The access code, entered once per device. localStorage may be blocked (private mode): then the code lives
// only for this visit, which still works, it just has to be entered again next time.

const KEY = 'tidslager.chat.code';
let memory = '';

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function storage(): Store | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function readCode(store: Store | null = storage()): string {
  try {
    return store?.getItem(KEY) ?? memory;
  } catch {
    return memory;
  }
}

export function saveCode(code: string, store: Store | null = storage()): void {
  memory = code.trim();
  try {
    store?.setItem(KEY, memory);
  } catch {
    // Blocked or full: the code stays in memory for this visit.
  }
}

export function forgetCode(store: Store | null = storage()): void {
  memory = '';
  try {
    store?.removeItem(KEY);
  } catch {
    // Nothing to do.
  }
}
