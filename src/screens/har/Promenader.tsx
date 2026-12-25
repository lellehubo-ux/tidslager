import { BranchEmpty } from '../../components/BranchEmpty';
import { walks } from '../../content/promenader';
import { t } from '../../i18n/t';
import { useRestoreScroll } from '../../nav/screenMemory';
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
