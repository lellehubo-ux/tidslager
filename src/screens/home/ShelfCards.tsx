import { CardCredit } from '../../components/CardCredit';
import { IconChevron, ModeIcon } from '../../components/icons';
import { CARD_IMAGES } from '../../content/cardImages';
import { useCatalogMap } from '../../content/useCatalogMap';
import { t, tOr } from '../../i18n/t';
import { branchLabel } from '../../nav/labels';
import type { BranchId } from '../../types';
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

// Då och nu leads with the timeline and Försvunnet Stockholm (Lelle 2026-12-25); Tona stays on the mode screen.
export function ThenNowShelf({ cards }: { cards: { branch: BranchId; href: string }[] }) {
  return (
    <Shelf id="then-now" mode="da-och-nu" title={t('home.thenNow.title')}>
      <div className="then-now-cards">
        {cards.map((card) => <ThenNowCard key={card.branch} {...card} />)}
      </div>
    </Shelf>
  );
}

function ThenNowCard({ branch, href }: { branch: BranchId; href: string }) {
  const map = useCatalogMap(CARD_IMAGES[branch]);
  return (
    <div>
      <a className="h-card" href={`#${href}`}>
        <span className="h-card-thumb">{map && <img src={map.thumb} alt="" loading="lazy" />}</span>
        <span className="h-card-title">
          {branchLabel(branch)}
          <span className="h-card-lead">{tOr(`branchLead.${branch}`, '')}</span>
        </span>
        <IconChevron />
      </a>
      {map && <CardCredit item={map} />}
    </div>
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
