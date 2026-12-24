import { fileInfo, isTooLarge } from '../arkivet/fileInfo';
import { t } from '../i18n/t';
import { profile } from '../profile';
import { premium } from '../profile/look';
import { IconExternal } from './icons';
import { SaveButton } from '../saved/SaveButton';
import type { ListItem } from '../types';

type FactsItem = ListItem & { citation?: string; rights?: string };

// Every source field the citation rule asks for, the link to the post and "open original" (hard rule 1).
// Shared by the map view and the item view in the timeline.
export function ItemFacts({ item }: { item: FactsItem }) {
  if (premium) return <FactsBox item={item} />;
  const newTab = profile.features.externalLinksInNewTab ? '_blank' : undefined;
  return (
    <>
      <p className="meta">
        {t('item.credit', { creator: item.creator, institution: item.institution })}
        <br />
        {t('item.objectId', { id: item.objectId })}
        <br />
        {t('item.licence', { licence: item.licence })}
        {item.citation && (
          <>
            <br />
            {t('item.citation', { text: item.citation })}
          </>
        )}
        {item.rights && (
          <>
            <br />
            {t('item.rights', { text: item.rights })}
          </>
        )}
        <br />
        {t('item.source', { id: item.id })}
      </p>
      <p>
        <a className="text-link" href={item.sourceUrl} target={newTab} rel="noreferrer">
          {t('home.dagens.openSource')}
        </a>
      </p>
      {/* Photos in the area and street files often have full === thumb and no known size: the button would only
          reopen the image already shown, so it is left out. Maps keep it (they carry fullBytes and show a zoom image). */}
      <SaveButton item={item} />
      <Original item={item} />
    </>
  );
}

// Premium look: the same fields as a fact box. Creator, institution, licence and the link stay visible;
// only the long citation and rights texts fold away.
function FactsBox({ item }: { item: FactsItem }) {
  const newTab = profile.features.externalLinksInNewTab ? '_blank' : undefined;
  return (
    <div className="facts">
      <dl className="facts-list">
        <div><dt>{t('facts.creator')}</dt><dd>{item.creator}</dd></div>
        <div><dt>{t('facts.institution')}</dt><dd>{item.institution}</dd></div>
        <div><dt>{t('facts.licence')}</dt><dd>{item.licence}</dd></div>
        <div><dt>{t('facts.objectId')}</dt><dd>{item.objectId}</dd></div>
        <div><dt>{t('facts.post')}</dt><dd>{t('facts.postValue', { id: item.id })}</dd></div>
      </dl>
      {(item.citation || item.rights) && (
        <details className="facts-more">
          <summary>{t('facts.more')}</summary>
          <dl className="facts-list">
            {item.citation && <div><dt>{t('facts.citation')}</dt><dd>{item.citation}</dd></div>}
            {item.rights && <div><dt>{t('facts.rights')}</dt><dd>{item.rights}</dd></div>}
          </dl>
        </details>
      )}
      <div className="button-row facts-actions">
        <a className="action-button is-secondary" href={item.sourceUrl} target={newTab} rel="noreferrer">
          {t('facts.open')} <IconExternal />
        </a>
        <SaveButton item={item} />
        <Original item={item} />
      </div>
    </div>
  );
}

function Original({ item }: { item: FactsItem }) {
  const newTab = profile.features.externalLinksInNewTab ? '_blank' : undefined;
  return (
    <>
      {item.fullDead ? (
        <p className="meta">{t('original.missing')}</p>
      ) : isTooLarge(item, profile.maxOriginalBytes) ? (
        <p className="meta">{t('original.tooLarge', { info: fileInfo(item) })}</p>
      ) : item.full === item.thumb && item.fullBytes === undefined ? null : (
        <a className="action-button original-link" href={item.full} target={newTab} rel="noreferrer">
          {t('original.open', { info: fileInfo(item) })}
        </a>
      )}
    </>
  );
}
