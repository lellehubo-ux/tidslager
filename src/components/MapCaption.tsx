import { yearText } from '../arkivet/maps';
import { t } from '../i18n/t';
import { profile } from '../profile';
import type { ListItem } from '../types';

// The thin source line under a map in full screen: title, year, creator, institution and the link to the post
// (hard rule 1 holds in full screen too).
export function MapCaption({ items }: { items: ListItem[] }) {
  const newTab = profile.features.externalLinksInNewTab ? '_blank' : undefined;
  return (
    <>
      {items.map((item) => (
        <p key={item.id}>
          <strong>{item.title}</strong>, {yearText(item)}. {t('item.credit', { creator: item.creator, institution: item.institution })}{' '}
          <a href={item.sourceUrl} target={newTab} rel="noreferrer">{t('map.sourceLink')}</a>
        </p>
      ))}
    </>
  );
}
