import { fileInfo, isTooLarge } from '../../arkivet/fileInfo';
import { CatalogImage } from '../../components/CatalogImage';
import { altText } from '../../components/altText';
import { LoadState } from '../../data/LoadState';
import { useJson } from '../../data/useJson';
import { t } from '../../i18n/t';
import { profile } from '../../profile';
import type { MapDetail } from '../../types';

// Map view: zoom image with pinch zoom, then every source field the citation rule asks for (SPEC §3).
export function KartDetail({ id }: { id: string }) {
  const { state, retry } = useJson<MapDetail>(`kartor/${id}.json`);
  return (
    <LoadState state={state} retry={retry}>
      {(item) => <DetailBody item={item} />}
    </LoadState>
  );
}

function DetailBody({ item }: { item: MapDetail }) {
  const newTab = profile.features.externalLinksInNewTab ? '_blank' : undefined;
  return (
    <article>
      <CatalogImage thumb={item.thumb} zoom={item.zoom} alt={altText(item)} zoomable />
      <h2>{item.title}</h2>
      <p className="meta">{item.year.label !== '-' ? item.year.label : item.madeAt}</p>
      {item.description && <p className="description">{item.description}</p>}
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
      {item.fullDead ? (
        <p className="meta">{t('original.missing')}</p>
      ) : isTooLarge(item, profile.maxOriginalBytes) ? (
        <p className="meta">{t('original.tooLarge', { info: fileInfo(item) })}</p>
      ) : (
        <a className="action-button original-link" href={item.full} target={newTab} rel="noreferrer">
          {t('original.open', { info: fileInfo(item) })}
        </a>
      )}
    </article>
  );
}
