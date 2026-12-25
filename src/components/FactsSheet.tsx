import { useCallback, useState, type ReactNode } from 'react';
import { yearText } from '../arkivet/maps';
import { t } from '../i18n/t';
import { profile } from '../profile';
import { SaveButton } from '../saved/SaveButton';
import type { ListItem } from '../types';
import { IconExternal } from './icons';
import { ShareAction } from './ShareAction';
import { Sheet } from './Sheet';
import { SourceStrip } from './SourceStrip';

export type FactsItem = ListItem & { citation?: string; rights?: string };

const newTab = profile.features.externalLinksInNewTab ? '_blank' : undefined;

// Premium facts (DESIGN-V2 §5.2): creator, institution and licence always visible, then Spara, the link to the post,
// Dela and "Om källan", which opens every source field in a sheet. `original` is the open-original control.
export function FactsBox({ item, original }: { item: FactsItem; original: ReactNode }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <div className="facts">
      <SourceStrip item={item} />
      <div className="action-row facts-actions">
        <SaveButton item={item} />
        <a className="action-button is-secondary" href={item.sourceUrl} target={newTab} rel="noreferrer">
          {t('source.link')} <IconExternal />
        </a>
        <ShareAction title={item.title} text={yearText(item) || undefined} url={item.sourceUrl} />
        <button type="button" className="action-button is-tertiary" onClick={() => setOpen(true)}>
          {t('facts.about')}
        </button>
      </div>
      <Sheet open={open} onClose={close} title={t('facts.about')}>
        <dl className="facts-list">
          <div><dt>{t('facts.creator')}</dt><dd>{item.creator}</dd></div>
          <div><dt>{t('facts.institution')}</dt><dd>{item.institution}</dd></div>
          <div><dt>{t('facts.licence')}</dt><dd>{item.licence}</dd></div>
          <div><dt>{t('facts.objectId')}</dt><dd>{item.objectId}</dd></div>
          <div><dt>{t('facts.post')}</dt><dd>{t('facts.postValue', { id: item.id })}</dd></div>
          <div><dt>{t('facts.time')}</dt><dd>{item.year.label}</dd></div>
          {item.citation && <div><dt>{t('facts.citation')}</dt><dd>{item.citation}</dd></div>}
          {item.rights && <div><dt>{t('facts.rights')}</dt><dd>{item.rights}</dd></div>}
        </dl>
        <div className="action-row">{original}</div>
      </Sheet>
    </div>
  );
}
