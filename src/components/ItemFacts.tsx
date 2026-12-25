import { fileInfo, isTooLarge } from '../arkivet/fileInfo';
import { t } from '../i18n/t';
import { profile } from '../profile';
import { premium } from '../profile/look';
import { SaveButton } from '../saved/SaveButton';
import { FactsBox, type FactsItem } from './FactsSheet';
import { ShareAction } from './ShareAction';

// Every source field the citation rule asks for, the link to the post and "open original" (hard rule 1).
// Shared by the map view and the item view in the timeline. Premium look: see FactsSheet.tsx.
export function ItemFacts({ item }: { item: FactsItem }) {
  if (premium) return <FactsBox item={item} original={<Original item={item} />} />;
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
      <ShareAction item={item} />
    </>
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
