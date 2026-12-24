import type { MouseEvent } from 'react';
import { t } from '../i18n/t';
import { goBack } from './historyStack';

// Large text Back button. Goes to the parent route, never out of the app.
// Steps back in the history when the parent is the previous entry (see historyStack.ts).
// The premium look draws it as a compact chevron with the label beside it (premium.css); the markup is the same.
export function BackButton({ to }: { to: string }) {
  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    goBack(to);
  };
  return (
    <a className="back-button" href={`#${to}`} onClick={onClick}>
      <span aria-hidden="true">←</span> <span className="back-label">{t('nav.back')}</span>
    </a>
  );
}
