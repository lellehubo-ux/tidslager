import { useState } from 'react';
import { t } from '../i18n/t';
import { profile } from '../profile';
import { shareDataFor, shareItem, type ShareResult } from '../share/share';
import type { ListItem } from '../types';
import { IconShare } from './icons';
import '../theme/walk-share.css';

type Shareable = Pick<ListItem, 'title' | 'year' | 'sourceUrl'>;

// "Dela" (DESIGN-V2 §5.2, UX review 24): title, year and the link to the Stockholmskällan post, never anything
// private. Shown only when the profile has features.share (hard rule 5: capability, not id). The check sits
// outside the hooks, so a profile without it (enkel) renders nothing and keeps no state.
export function ShareAction({ item }: { item: Shareable }) {
  if (!profile.features.share) return null;
  return <Share item={item} />;
}

function Share({ item }: { item: Shareable }) {
  const [result, setResult] = useState<ShareResult | null>(null);
  const onClick = async () => {
    setResult(null);
    setResult(await shareItem(shareDataFor(item), navigator));
  };
  return (
    <>
      <button type="button" className="action-button is-tertiary share-action" onClick={() => void onClick()}>
        <IconShare /> {t('share.action')}
      </button>
      {/* No popup: the outcome is a line of text. On failure the link itself is shown, so it can be copied by hand. */}
      <p role="status" className="meta share-status">
        {result === 'copied' && t('share.copied')}
        {result === 'failed' && t('share.failed', { url: item.sourceUrl })}
      </p>
    </>
  );
}
