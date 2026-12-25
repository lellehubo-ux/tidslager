import { t } from '../i18n/t';
import { IconShare } from './icons';

// "Dela" through the system share sheet (Web Share API, DESIGN-V2 §5.2). Rendered only where the browser has it;
// shares the title, the year and the link to the post, never anything private.
export function ShareAction({ title, text, url }: { title: string; text?: string; url: string }) {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') return null;
  const share = async () => {
    try {
      await navigator.share({ title, text, url });
    } catch (error) {
      // AbortError: the user closed the sheet. Anything else: nothing to do, the link is still on the page.
      if ((error as Error).name !== 'AbortError') console.error('Share failed', (error as Error).name);
    }
  };
  return (
    <button type="button" className="action-button is-tertiary share-action" onClick={() => void share()}>
      <IconShare /> {t('share.action')}
    </button>
  );
}
