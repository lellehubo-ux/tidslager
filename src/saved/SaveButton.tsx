import { useState } from 'react';
import { yearText } from '../arkivet/maps';
import { t } from '../i18n/t';
import { haptic } from '../nav/haptic';
import { pathFor } from '../nav/routes';
import { useRoute } from '../nav/useRoute';
import { profile } from '../profile';
import type { ListItem } from '../types';
import { savedPath } from './savedPath';
import { isSaved, save, unsave, useSaved } from './savedStore';

// "Spara" on an item's own view. Shown only when the profile has the Sparat branch (hard rule 5: capability, not id).
// The check sits outside the hooks, so a profile without Sparat (enkel) adds no listeners per item.
export function SaveButton({ item }: { item: ListItem }) {
  if (!pathFor(profile, 'sparat')) return null;
  return <Toggle item={item} />;
}

function Toggle({ item }: { item: ListItem }) {
  const saved = useSaved();
  const route = useRoute();
  const [failed, setFailed] = useState(false);
  const on = isSaved(saved, item.id);
  const toggle = () => {
    const ok = on
      ? unsave(item.id)
      : save({ id: item.id, title: item.title, year: yearText(item), thumb: item.thumb, path: savedPath(profile, item, route) });
    setFailed(!ok);
    if (ok && !on) haptic('light');
  };
  return (
    <>
      <button type="button" className="action-button save-button" aria-pressed={on} onClick={toggle}>
        {on ? t('saved.remove') : t('saved.save')}
      </button>
      {failed && <p role="status" className="meta">{t('saved.failed')}</p>}
    </>
  );
}
