import { t } from '../i18n/t';
import { profile } from '../profile';
import type { ListItem } from '../types';

const newTab = profile.features.externalLinksInNewTab ? '_blank' : undefined;

type Credited = Pick<ListItem, 'creator' | 'institution' | 'licence' | 'sourceUrl'>;

// The compact credit line under a card picture (hard rules 1 and 2): creator, institution, licence and the link to
// the post. Rendered outside the card's own link, so the source link is a separate tap target. `label` names the
// picture when a card shows more than one (e.g. the year in Tona mellan åren).
export function CardCredit({ item, label }: { item: Credited; label?: string }) {
  return (
    <p className="meta card-credit">
      {label && <span className="card-credit-label">{label}: </span>}
      {item.creator} · {item.institution} · {item.licence} ·{' '}
      <a href={item.sourceUrl} target={newTab} rel="noreferrer">{t('source.link')}&nbsp;↗</a>
    </p>
  );
}
