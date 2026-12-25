import { t } from '../i18n/t';
import type { ListItem } from '../types';

// Creator, institution and licence, always visible under a map or picture (hard rules 1 and 2, DESIGN-V2 §5.2).
// The link to the post sits in the action row right below.
export function SourceStrip({ item }: { item: Pick<ListItem, 'creator' | 'institution' | 'licence'> }) {
  return (
    <dl className="source-strip">
      <div className="src-line">
        <dt className="visually-hidden">{t('facts.creator')}</dt>
        <dd className="src-creator">{item.creator}</dd>
      </div>
      <div className="src-line is-meta">
        <dt className="visually-hidden">{t('facts.institution')}</dt>
        <dd>{item.institution}</dd>
        <dt className="visually-hidden">{t('facts.licence')}</dt>
        <dd><span className="licence-pill">{item.licence}</span></dd>
      </div>
    </dl>
  );
}
