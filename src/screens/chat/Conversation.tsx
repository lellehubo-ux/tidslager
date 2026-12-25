import { useEffect, useRef } from 'react';
import { splitAnswer } from '../../chat/answer';
import { starterQuestions } from '../../chat/starters';
import type { useChat } from '../../chat/useChat';
import { t } from '../../i18n/t';
import { AnswerView } from './AnswerView';
import { Composer } from './Composer';
import { Suggestions } from './Suggestions';

type Chat = ReturnType<typeof useChat>;

// The conversation: AI label, the item asked about, messages, suggested questions and the input at the bottom.
export function Conversation({ chat }: { chat: Chat }) {
  const { session, busy, send, web, setWeb, status, clear } = chat;
  const end = useRef<HTMLDivElement>(null);
  const messages = session.messages;
  const last = messages[messages.length - 1];
  const lastLength = last?.text.length ?? 0;

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end', behavior: 'smooth' });
  }, [messages.length, lastLength]);

  const followUps = last?.role === 'assistant' && !busy && !last.error ? splitAnswer(last.text).suggestions : [];
  const ask = (question: string) => void send(question);

  return (
    <div className="chat-screen">
      <p className="chat-ai-label">{t('chat.aiLabel')}</p>
      {session.context && <p className="chat-about">{t('chat.about', { title: session.context.title })}</p>}
      {status && status.enabled && status.remaining < 0.15 && <p className="meta">{t('chat.remainingLow')}</p>}
      {status && !status.enabled && <p className="chat-error">{t('chat.error.disabled')}</p>}

      <ol className="chat-messages">
        {messages.map((m, i) => (
          <li key={i} className={`chat-message is-${m.role}`}>
            {m.role === 'user' ? (
              <p className="chat-question">{m.text}</p>
            ) : (
              <AnswerView message={m} streaming={busy && i === messages.length - 1}
                onRetry={() => ask(messages[i - 1]?.text ?? '')} anchor={`chat-src-${i}`} />
            )}
          </li>
        ))}
      </ol>

      {messages.length === 0 && (
        <Suggestions heading={t('chat.suggestHeading')} items={starterQuestions(session.context, session.returnTo)} onPick={ask} disabled={busy} />
      )}
      {followUps.length > 0 && <Suggestions heading={t('chat.followHeading')} items={followUps} onPick={ask} disabled={busy} />}
      {messages.length > 0 && !busy && (
        <button type="button" className="text-button chat-clear" onClick={clear}>{t('chat.clear')}</button>
      )}
      <div ref={end} className="chat-end" />
      <Composer busy={busy} web={web} onWeb={setWeb} onSend={ask} />
    </div>
  );
}
