// State of the Fråga screen: the conversation, streaming, the web toggle and the access code.
import { useCallback, useEffect, useRef, useState } from 'react';
import { splitAnswer } from './answer';
import { fetchStatus, streamChat, type ChatTurn } from './chatApi';
import { forgetCode, readCode, saveCode } from './codeStore';
import { chatEndpoint } from './config';
import { loadSession, saveSession, type ChatMessage, type ChatSession } from './session';

const MAX_TURNS_SENT = 10;

/** The turns sent to the server: plain text, answers without their follow-up block, failed turns left out. */
export function historyOf(messages: ChatMessage[]): ChatTurn[] {
  const turns: ChatTurn[] = [];
  for (const m of messages) {
    if (m.error) continue;
    const content = m.role === 'assistant' ? splitAnswer(m.text).body : m.text;
    if (content.trim()) turns.push({ role: m.role, content });
  }
  // The server needs the turns to start with a question; an answer whose question failed is dropped with it.
  while (turns.length && turns[0]?.role !== 'user') turns.shift();
  return turns.slice(-MAX_TURNS_SENT);
}

export function useChat() {
  const [session, setSession] = useState<ChatSession>(loadSession);
  const [code, setCode] = useState(readCode);
  const [web, setWeb] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ enabled: boolean; remaining: number } | null>(null);
  const abort = useRef<AbortController | null>(null);
  const endpoint = chatEndpoint();

  useEffect(() => {
    if (!endpoint) return;
    let live = true;
    void (async () => {
      const s = await fetchStatus(endpoint);
      if (live) setStatus(s);
    })();
    return () => {
      live = false;
      abort.current?.abort();
    };
  }, [endpoint]);

  const update = useCallback((change: (s: ChatSession) => ChatSession) => {
    setSession((previous) => {
      const next = change(previous);
      saveSession(next);
      return next;
    });
  }, []);

  const patchLast = useCallback(
    (patch: (m: ChatMessage) => ChatMessage) =>
      update((s) => ({ ...s, messages: s.messages.map((m, i) => (i === s.messages.length - 1 ? patch(m) : m)) })),
    [update],
  );

  const send = useCallback(
    async (question: string) => {
      const text = question.trim();
      if (!text || busy || !endpoint) return;
      const asked: ChatMessage = { role: 'user', text };
      const messages = [...session.messages, asked];
      update((s) => ({ ...s, messages: [...s.messages, asked, { role: 'assistant', text: '', web }] }));
      setBusy(true);
      abort.current = new AbortController();
      const result = await streamChat({
        endpoint,
        code,
        web,
        messages: historyOf(messages),
        context: session.context,
        signal: abort.current.signal,
        onDelta: (delta) => patchLast((m) => ({ ...m, text: m.text + delta })),
        onSources: (sources) => patchLast((m) => ({ ...m, sources })),
      });
      setBusy(false);
      if (!result.ok) {
        patchLast((m) => ({ ...m, error: result.error }));
        if (result.error === 'code') {
          forgetCode();
          setCode('');
        }
      }
    },
    [busy, code, endpoint, patchLast, session.context, session.messages, update, web],
  );

  const acceptCode = useCallback((value: string) => {
    saveCode(value);
    setCode(value.trim());
  }, []);

  const clear = useCallback(() => update((s) => ({ ...s, messages: [], context: undefined })), [update]);

  return { session, endpoint, code, acceptCode, web, setWeb, busy, status, send, clear };
}
