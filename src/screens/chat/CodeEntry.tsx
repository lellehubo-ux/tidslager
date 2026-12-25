import { useState, type FormEvent } from 'react';
import { t, type StringKey } from '../../i18n/t';
import { verifyCode } from '../../chat/chatApi';

// The access code, asked for once per device. Checked against the service (free), then kept in localStorage.
export function CodeEntry({ endpoint, onAccepted }: { endpoint: string; onAccepted: (code: string) => void }) {
  const [value, setValue] = useState('');
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<StringKey | null>(null);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const code = value.trim();
    if (!code || checking) return;
    setChecking(true);
    setError(null);
    const result = await verifyCode(endpoint, code);
    setChecking(false);
    if (result === 'ok') onAccepted(code);
    else setError(result === 'code' ? 'chat.error.code' : result === 'offline' ? 'chat.error.offline' : 'chat.error.failed');
  };

  return (
    <form className="chat-code" onSubmit={(e) => void onSubmit(e)}>
      <h2 className="chat-code-title">{t('chat.code.title')}</h2>
      <p>{t('chat.code.text')}</p>
      <label className="chat-code-field">
        <span>{t('chat.code.label')}</span>
        <input type="password" autoComplete="off" autoCapitalize="none" spellCheck={false} value={value}
          onChange={(e) => setValue(e.target.value)} aria-invalid={error === 'chat.error.code'} />
      </label>
      <p role="status" className={error ? 'chat-error' : 'meta'}>{error ? t(error) : checking ? t('chat.code.checking') : ''}</p>
      <button type="submit" className="action-button is-primary" disabled={checking || !value.trim()}>
        {t('chat.code.submit')}
      </button>
    </form>
  );
}
