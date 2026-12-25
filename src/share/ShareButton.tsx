import { useState } from 'react';
import { t } from '../i18n/t';
import { profile } from '../profile';
import type { ListItem } from '../types';
import { shareDataFor, shareItem, type ShareResult } from './share';
import '../theme/walk-share.css';

// "Dela" on a map or picture. Shown only when the profile has features.share (hard rule 5: capability, not id).
// The check sits outside the hooks, so a profile without it (enkel) renders nothing and keeps no state.
export function ShareButton({ item }: { item: Pick<ListItem, 'title' | 'year' | 'sourceUrl'> }) {
  if (!profile.features.share) return null;
  return <Share item={item} />;
}

function Share({ item }: { item: Pick<ListItem, 'title' | 'year' | 'sourceUrl'> }) {
  const [result, setResult] = useState<ShareResult | null>(null);
  const onClick = async () => {
    setResult(null);
    setResult(await shareItem(shareDataFor(item), navigator));
  };
  return (
    <>
      <button type="button" className="action-button share-button" onClick={() => void onClick()}>
        {t('share.button')}
      </button>
      {/* No popup: the outcome is a line of text. On failure the link itself is shown, so it can be copied by hand. */}
      <p role="status" className="meta share-status">
        {result === 'copied' && t('share.copied')}
        {result === 'failed' && t('share.failed', { url: item.sourceUrl })}
      </p>
    </>
  );
}
