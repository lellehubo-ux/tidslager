import type { ReactNode } from 'react';
import { t } from '../i18n/t';
import type { JsonState } from './useJson';

// Shared loading and error view with a text retry button (enkel: no silent failures).
export function LoadState<T>({
  state,
  retry,
  children,
}: {
  state: JsonState<T>;
  retry: () => void;
  children: (data: T) => ReactNode;
}) {
  if (state.status === 'loading') return <p role="status">{t('data.loading')}</p>;
  if (state.status === 'error') {
    return (
      <div className="image-error" role="alert">
        <p>{t('data.error')}</p>
        <button type="button" className="action-button" onClick={retry}>
          {t('action.retry')}
        </button>
      </div>
    );
  }
  return <>{children(state.data)}</>;
}
