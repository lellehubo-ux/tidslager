import { useId, useState, type FormEvent, type KeyboardEvent } from 'react';
import { t } from '../../i18n/t';

// Free-text input with a send button, and the web toggle (off by default) with a line on what it costs.
export function Composer({ busy, web, onWeb, onSend }: {
  busy: boolean;
  web: boolean;
  onWeb: (on: boolean) => void;
  onSend: (question: string) => void;
}) {
  const [text, setText] = useState('');
  const hintId = useId();

  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    const question = text.trim();
    if (!question || busy) return;
    onSend(question);
    setText('');
  };

  // Enter sends on a keyboard; Shift+Enter makes a new line. On a phone the send button does it.
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) submit(event);
  };

  return (
    <form className="chat-composer" onSubmit={submit}>
      <label className="chat-web">
        <input type="checkbox" role="switch" checked={web} onChange={(e) => onWeb(e.target.checked)} aria-describedby={hintId} />
        <span>{t('chat.web')}</span>
      </label>
      {web && <p id={hintId} className="chat-web-hint">{t('chat.webHint')}</p>}
      <div className="chat-input-row">
        <label className="visually-hidden" htmlFor={`${hintId}-q`}>{t('chat.placeholder')}</label>
        <textarea id={`${hintId}-q`} rows={1} maxLength={800} value={text} placeholder={t('chat.placeholder')}
          enterKeyHint="send" onChange={(e) => setText(e.target.value)} onKeyDown={onKeyDown} />
        <button type="submit" className="action-button is-primary chat-send" disabled={busy || !text.trim()}>
          {t('chat.send')}
        </button>
      </div>
    </form>
  );
}
