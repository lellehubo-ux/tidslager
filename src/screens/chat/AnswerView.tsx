import { citedSources, linesOf, splitAnswer } from '../../chat/answer';
import type { ChatMessage } from '../../chat/session';
import { t, type StringKey } from '../../i18n/t';
import { SourceCards } from './SourceCards';

// One answer: the text with numbered source marks, then the sources as cards. Errors are a calm line of text.
export function AnswerView({ message, streaming, onRetry, anchor }: {
  message: ChatMessage;
  streaming: boolean;
  onRetry: () => void;
  /** Prefix for the source cards' ids, unique per answer. */
  anchor: string;
}) {
  const { body } = splitAnswer(message.text);
  const cited = citedSources(body, message.sources?.catalogue ?? []);
  const lines = linesOf(body, cited);

  return (
    <div className="chat-answer" aria-busy={streaming}>
      {streaming && !body && <p className="meta chat-thinking" role="status">{t('chat.thinking')}</p>}
      {lines.map((line, i) =>
        'heading' in line ? (
          <h3 key={i} className="chat-answer-heading">{line.heading}</h3>
        ) : (
          <p key={i}>
            {line.pieces.map((piece, j) =>
              'text' in piece ? (
                <span key={j}>{piece.text}</span>
              ) : (
                // A button, not a #link: the app routes on the hash. It scrolls to the source card.
                <button key={j} type="button" className="chat-ref" aria-label={t('chat.refLabel', { n: piece.ref })}
                  onClick={() => document.getElementById(`${anchor}-${piece.id}`)?.scrollIntoView({ block: 'center' })}>
                  {piece.ref}
                </button>
              ),
            )}
          </p>
        ),
      )}
      {message.error && (
        <div className="chat-error-box" role="alert">
          <p className="chat-error">{t(`chat.error.${message.error}` as StringKey)}</p>
          {(message.error === 'failed' || message.error === 'offline') && (
            <button type="button" className="action-button is-secondary" onClick={onRetry}>{t('chat.retry')}</button>
          )}
        </div>
      )}
      {!streaming && message.sources && <SourceCards cited={cited} web={message.sources.web} anchor={anchor} />}
    </div>
  );
}
