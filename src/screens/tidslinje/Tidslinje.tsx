import { LoadState } from '../../data/LoadState';
import { useJson } from '../../data/useJson';
import { t, tOr } from '../../i18n/t';
import { useRestoreScroll } from '../../nav/screenMemory';
import { profile } from '../../profile';
import { decadeLabel, TIDSLINJE_PATH } from '../../tidslinje/timeline';
import type { AreaIndex } from '../../types';

export const areaName = (id: string): string => tOr(`area.${id}`, id);

export const isKnownArea = (id: string): boolean => profile.defaultAreas.includes(id);

export const countText = (count: number): string =>
  count === 1 ? t('tidslinje.count.one') : t('tidslinje.count', { count });

// Platsens tidslinje, first screen: one large button per area in the profile (SPEC §3).
export function AreaPicker() {
  return (
    <div>
      <p>{t('tidslinje.intro')}</p>
      <ul className="mode-cards">
        {profile.defaultAreas.map((id) => (
          <li key={id}>
            <a href={`#${TIDSLINJE_PATH}/${encodeURIComponent(id)}`}>{areaName(id)}</a>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Second screen: the decades of one area, oldest first, each with its number of maps and pictures.
export function DecadeList({ area }: { area: string }) {
  const { state, retry } = useJson<AreaIndex>(`omraden/${area}/index.json`);
  return (
    <LoadState state={state} retry={retry}>
      {(index) => <DecadeListBody index={index} area={area} />}
    </LoadState>
  );
}

function DecadeListBody({ index, area }: { index: AreaIndex; area: string }) {
  // Back from a decade lands on the same row: the decades are child routes, so this memory survives the trip.
  useRestoreScroll(`${TIDSLINJE_PATH.slice(1)}/${area}`);
  return (
    <div>
      <h2>{areaName(area)}</h2>
      <p>{t('tidslinje.areaIntro')}</p>
      <ul className="mode-cards">
        {index.decades.map(({ decade, count }) => (
          <li key={decade}>
            <a className="decade-row" href={`#${TIDSLINJE_PATH}/${encodeURIComponent(area)}/${decade}`}>
              <span>{decadeLabel(decade)}</span>
              <span className="meta">{countText(count)}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
