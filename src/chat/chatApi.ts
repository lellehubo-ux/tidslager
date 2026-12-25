// Calls to server/chat. The access code goes in the Authorization header; nothing private is ever sent:
// only the conversation typed here and, for "Fråga om den här", the item's public id, title and time.
import type { CatalogueSource, WebSource } from './answer';
import { createSseParser } from './sse';

export type ChatError = 'code' | 'budget' | 'daily' | 'disabled' | 'offline' | 'failed' | 'invalid';

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface ItemContext {
  id: number;
  title: string;
  tid: string;
}

export interface StreamOptions {
  endpoint: string;
  code: string;
  messages: ChatTurn[];
  context?: ItemContext;
  web: boolean;
  signal?: AbortSignal;
  onDelta: (text: string) => void;
  onSources: (sources: { catalogue: CatalogueSource[]; web: WebSource[] }) => void;
}

export type StreamResult = { ok: true } | { ok: false; error: ChatError };

const KNOWN: ChatError[] = ['code', 'budget', 'daily', 'disabled', 'invalid'];

async function errorOf(response: Response): Promise<ChatError> {
  try {
    const body = (await response.json()) as { code?: string };
    return KNOWN.includes(body.code as ChatError) ? (body.code as ChatError) : 'failed';
  } catch {
    return 'failed';
  }
}

export async function streamChat(o: StreamOptions): Promise<StreamResult> {
  let response: Response;
  try {
    response = await fetch(`${o.endpoint}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${o.code}` },
      body: JSON.stringify({ messages: o.messages, context: o.context, web: o.web }),
      signal: o.signal,
    });
  } catch {
    return { ok: false, error: navigator.onLine === false ? 'offline' : 'failed' };
  }
  if (!response.ok || !response.body) return { ok: false, error: await errorOf(response) };

  let result: StreamResult = { ok: false, error: 'failed' };
  const parse = createSseParser(({ event, data }) => {
    const d = data as Record<string, unknown>;
    if (event === 'delta' && typeof d.text === 'string') o.onDelta(d.text);
    else if (event === 'sources') o.onSources({ catalogue: (d.catalogue as CatalogueSource[]) ?? [], web: (d.web as WebSource[]) ?? [] });
    else if (event === 'done') result = { ok: true };
    else if (event === 'error') result = { ok: false, error: 'failed' };
  });
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      parse(decoder.decode(value, { stream: true }));
    }
    parse(decoder.decode());
  } catch {
    return { ok: false, error: navigator.onLine === false ? 'offline' : 'failed' };
  }
  return result;
}

/** Checks a code without asking anything (no cost). */
export async function verifyCode(endpoint: string, code: string): Promise<'ok' | ChatError> {
  try {
    const response = await fetch(`${endpoint}/api/chat/verify`, { method: 'POST', headers: { Authorization: `Bearer ${code}` } });
    if (response.status === 204) return 'ok';
    return response.status === 401 ? 'code' : 'failed';
  } catch {
    return navigator.onLine === false ? 'offline' : 'failed';
  }
}

/** Whether the chat is on and how much of the month's room is left (0–1). Null when the service cannot be reached. */
export async function fetchStatus(endpoint: string): Promise<{ enabled: boolean; remaining: number } | null> {
  try {
    const response = await fetch(`${endpoint}/api/chat/status`);
    return response.ok ? ((await response.json()) as { enabled: boolean; remaining: number }) : null;
  } catch {
    return null;
  }
}
