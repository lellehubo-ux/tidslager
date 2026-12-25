import type { ReactNode } from 'react';
import { EmptyState } from '../components/EmptyState';
import { IconCloudOff } from '../components/icons';
import { t } from '../i18n/t';
import { premium } from '../profile/look';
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
  if (state.status === 'loading') {
    // Premium look: a quiet placeholder surface instead of a line of text; the text stays for screen readers.
    if (premium) {
      return (
        <div className="skeleton" role="status">
          <span className="visually-hidden">{t('data.loading')}</span>
        </div>
      );
    }
    return <p role="status">{t('data.loading')}</p>;
  }
  if (state.status === 'error') {
    // Premium look: a calm empty state with one way on instead of a red frame (DESIGN-V2 §8).
    if (premium) {
      return (
        <div role="alert">
          <EmptyState icon={<IconCloudOff />} title={t('empty.error.title')} text={t('empty.error.text')}
            action={{ onClick: retry, label: t('action.retry') }} primary />
        </div>
      );
    }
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
