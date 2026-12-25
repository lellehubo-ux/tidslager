import type { MouseEvent } from 'react';
import { IconChevronLeft } from '../components/icons';
import { t } from '../i18n/t';
import { premium } from '../profile/look';
import { goBack } from './historyStack';

// Large text Back button. Goes to the parent route, never out of the app.
// Steps back in the history when the parent is the previous entry (see historyStack.ts).
// Plain look: "← Tillbaka", exactly as in enkel-v1.0. Premium look: a chevron and the parent's name ("‹ Här").
export function BackButton({ to, label }: { to: string; label?: string }) {
  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    goBack(to);
  };
  if (premium) {
    const name = label ?? t('nav.back');
    return (
      <a className="back-button" href={`#${to}`} onClick={onClick} aria-label={label ? t('nav.backTo', { name }) : undefined}>
        <IconChevronLeft /> <span className="back-label">{name}</span>
      </a>
    );
  }
  return (
    <a className="back-button" href={`#${to}`} onClick={onClick}>
      <span aria-hidden="true">←</span> <span className="back-label">{t('nav.back')}</span>
    </a>
  );
}
