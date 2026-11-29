import { t } from '../i18n/t';

// Large text Back button. Goes to the parent route, never out of the app.
export function BackButton({ to }: { to: string }) {
  return (
    <a className="back-button" href={`#${to}`}>
      <span aria-hidden="true">←</span> {t('nav.back')}
    </a>
  );
}
