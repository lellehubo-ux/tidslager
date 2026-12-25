// The conversation and the item asked about live only for this visit (sessionStorage, memory as fallback).
// Nothing here is ever written to localStorage or IndexedDB.
import type { CatalogueSource, WebSource } from './answer';
import type { ChatError, ItemContext } from './chatApi';

export interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  web?: boolean;
  sources?: { catalogue: CatalogueSource[]; web: WebSource[] };
  error?: ChatError;
}

export interface ChatSession {
  messages: ChatMessage[];
  context?: ItemContext;
  returnTo: string;
}

const KEY = 'tidslager.chat.session';
export const CHAT_PATH = '/fraga';
let memory: ChatSession = { messages: [], returnTo: '/' };

export function loadSession(): ChatSession {
  try {
    const saved = JSON.parse(window.sessionStorage.getItem(KEY) ?? 'null') as ChatSession | null;
    if (saved && Array.isArray(saved.messages) && typeof saved.returnTo === 'string') memory = saved;
  } catch {
    // Blocked or damaged: keep what is in memory.
  }
  return memory;
}

export function saveSession(session: ChatSession): void {
  memory = session;
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(session));
  } catch {
    // Blocked or full: the conversation lasts until the page is closed.
  }
}

/** Opens Fråga, optionally about one catalogue item, and remembers where Back leads. */
export function openChat(context?: ItemContext): void {
  const current = window.location.hash.replace(/^#/, '') || '/';
  const session = loadSession();
  const returnTo = current.startsWith(CHAT_PATH) ? session.returnTo : current;
  // A new item starts a new conversation about it; without an item the conversation goes on, about no item.
  const fresh = context !== undefined && context.id !== session.context?.id;
  saveSession({ messages: fresh ? [] : session.messages, context, returnTo });
  window.location.hash = `#${CHAT_PATH}`;
}
