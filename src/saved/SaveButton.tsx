import { yearText } from '../arkivet/maps';
import { t } from '../i18n/t';
import { useRoute } from '../nav/useRoute';
import { pathFor } from '../nav/routes';
import { profile } from '../profile';
import type { ListItem } from '../types';
import { isSaved, save, unsave, useSaved } from './savedStore';

// "Spara" on an item's own view. Shown only when the profile has the Sparat branch (hard rule 5: capability, not id).
export function SaveButton({ item }: { item: ListItem }) {
  const saved = useSaved();
  const route = useRoute();
  if (!pathFor(profile, 'sparat')) return null;
  const on = isSaved(saved, item.id);
  const toggle = () =>
    on
      ? unsave(item.id)
      : save({ id: item.id, title: item.title, year: yearText(item), thumb: item.thumb, path: `/${route.join('/')}` });
  return (
    <button type="button" className="action-button save-button" aria-pressed={on} onClick={toggle}>
      {on ? t('saved.remove') : t('saved.save')}
    </button>
  );
}
