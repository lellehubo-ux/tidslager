import { BranchEmpty } from '../../components/BranchEmpty';
import { CardCredit } from '../../components/CardCredit';
import { walks } from '../../content/promenader';
import { useCatalogMap } from '../../content/useCatalogMap';
import { t } from '../../i18n/t';
import { useRestoreScroll } from '../../nav/screenMemory';
import { premium } from '../../profile/look';
import type { Walk } from '../../types';
import { WalkView } from './WalkView';

export const PROMENADER_PATH = '/har/promenader';

// Promenader (step 9): curated walks with numbered stops on a georeferenced map. promenader/<walkId>.
export function Promenader({ rest }: { rest: string[] }) {
  const [walkId] = rest;
  if (!walkId) return <WalkList />;
  const walk = walks.find((w) => w.id === walkId);
  return walk ? <WalkView walk={walk} /> : <p>{t('walk.notFound')}</p>;
}

function WalkList() {
  useRestoreScroll(PROMENADER_PATH.slice(1));
  return (
    <section>
      <p>{t('walk.intro')}</p>
      {walks.length === 0 ? (
        <BranchEmpty branch="promenader" />
      ) : premium ? (
        <ul className="walk-cards">
          {walks.map((walk) => <WalkCard key={walk.id} walk={walk} />)}
        </ul>
      ) : (
        <ul className="link-list">
          {walks.map((walk) => (
            <li key={walk.id}>
              <a className="text-link" href={`#${PROMENADER_PATH}/${walk.id}`}>
                {walk.title}
              </a>
              <span className="meta"> {t('walk.stops', { count: walk.stops.length })}</span>
              {!walk.approved && <span className="meta"> {t('home.dagens.draft')}</span>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// A walk as a large card (premium look): its map, title and number of stops, with the map's credit right below.
function WalkCard({ walk }: { walk: Walk }) {
  const map = useCatalogMap(walk.mapId);
  return (
    <li>
      <a className="featured-card" href={`#${PROMENADER_PATH}/${walk.id}`}>
        <span className="featured-card-image">{map && <img src={map.thumb} alt="" />}</span>
        <span className="featured-card-body">
          <span className="featured-card-title">{walk.title}</span>
          <span className="featured-card-lead">
            {t('walk.stops', { count: walk.stops.length })}
            {!walk.approved && ` · ${t('home.dagens.draft')}`}
          </span>
          <span className="featured-card-foot">
            <span />
            <span className="pill-button is-primary">{t('walk.open')}</span>
          </span>
        </span>
      </a>
      {map && <CardCredit item={map} />}
    </li>
  );
}
