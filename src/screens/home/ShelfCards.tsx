import { yearText } from '../../arkivet/maps';
import { CardCredit } from '../../components/CardCredit';
import { IconChevron, ModeIcon } from '../../components/icons';
import { CARD_IMAGES } from '../../content/cardImages';
import { useCatalogMap } from '../../content/useCatalogMap';
import { useJson } from '../../data/useJson';
import { t, tOr } from '../../i18n/t';
import { branchLabel } from '../../nav/labels';
import type { GeorefIndexEntry } from '../../types';
import { Shelf } from './Shelf';

// The smaller shelves of the premium Home (DESIGN-V2 §3.3). Pictures are public catalogue maps, each with its
// credit line right under the card (hard rules 1 and 2); nothing on Home reads private data or asks for the location.

export function HereShelf({ fotter, pictures }: { fotter: string; pictures?: string }) {
  const map = useCatalogMap(CARD_IMAGES['kartan-under-fotterna']);
  return (
    <Shelf id="here" mode="har" title={t('home.here.shelf')} className="shelf-here">
      <div className="here-card">
        <span className="here-image">{map && <img src={map.thumb} alt="" loading="lazy" />}</span>
        <div className="here-body">
          <p className="here-title">{t('home.here.title')}</p>
          <div className="action-row">
            <a className="action-button is-primary" href={`#${fotter}`}>{t('home.here.action')}</a>
            {pictures && <a className="text-button" href={`#${pictures}`}>{t('home.here.pictures')} ›</a>}
          </div>
          <p className="meta">{t('home.here.privacy')}</p>
        </div>
      </div>
      {map && <CardCredit item={map} />}
    </Shelf>
  );
}

export function TonaShelf({ tona }: { tona: string }) {
  const { state } = useJson<GeorefIndexEntry[]>('georef/index.json');
  const entries = state.status === 'ready' ? state.data : [];
  const a = useCatalogMap(entries[0]?.mapId);
  const b = useCatalogMap(entries[1]?.mapId);
  const [older, newer] = a && b && (a.year.from ?? 0) > (b.year.from ?? 0) ? [b, a] : [a, b];
  return (
    <Shelf id="tona" mode="da-och-nu" title={t('home.tona.title')}>
      <a className="tona-card" href={`#${tona}`}>
        <span className="tona-split" aria-hidden="true">
          {newer && <img className="tona-right" src={newer.thumb} alt="" loading="lazy" />}
          {older && <img className="tona-left" src={older.thumb} alt="" loading="lazy" />}
          {older && <span className="tona-year is-left">{yearText(older)}</span>}
          {newer && <span className="tona-year is-right">{yearText(newer)}</span>}
        </span>
        <span className="tona-lead">{tOr('branchLead.tona', '')} <IconChevron /></span>
      </a>
      {older && <CardCredit item={older} label={yearText(older)} />}
      {newer && <CardCredit item={newer} label={yearText(newer)} />}
    </Shelf>
  );
}

export function DetectiveShelf({ detective }: { detective: string }) {
  const map = useCatalogMap(CARD_IMAGES.kartdetektiven);
  return (
    <Shelf id="detective" mode="arkivet" title={branchLabel('kartdetektiven')}>
      <a className="h-card" href={`#${detective}`}>
        <span className="h-card-thumb">{map && <img src={map.thumb} alt="" loading="lazy" />}</span>
        <span className="h-card-title">{t('home.detective.title')}</span>
        <span className="pill-button">{t('home.detective.action')}</span>
      </a>
      {map && <CardCredit item={map} />}
    </Shelf>
  );
}

export function MineShelf({ mine }: { mine: string }) {
  return (
    <section className="shelf shelf-mine" aria-label={tOr('mode.mitt-stockholm', '')}>
      <ul className="inset-list">
        <li>
          <a className="branch-row" href={`#${mine}`}>
            <span className="branch-row-icon"><ModeIcon mode="mitt-stockholm" /></span>
            <span className="branch-row-text">
              <span className="branch-row-title">{tOr('mode.mitt-stockholm', '')}</span>
              <span className="branch-row-lead">{t('home.mine.row')}</span>
            </span>
            <span className="branch-row-chevron"><IconChevron /></span>
          </a>
        </li>
      </ul>
    </section>
  );
}
