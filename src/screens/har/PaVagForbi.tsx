import { useEffect } from 'react';
import { LoadState } from '../../data/LoadState';
import { useJson } from '../../data/useJson';
import { nearbyMaps, staysInBranch } from '../../har/nearby';
import { useFollowPosition } from '../../har/useFollowPosition';
import { t } from '../../i18n/t';
import { useRestoreScroll } from '../../nav/screenMemory';
import { profile } from '../../profile';
import type { ListItem } from '../../types';
import { KartDetail } from '../arkivet/KartDetail';
import { MapRow } from '../arkivet/MapRow';

export const FORBI_PATH = '/har/pa-vag-forbi';
const NEAR_M = 250;
const FAR_M = 1000;

// The last position found, kept in memory only so Back from a map shows the same list (SPEC §6: never stored).
let lastPosition: { lat: number; lon: number } | null = null;

// På väg förbi (step 9): maps whose Stockholmskällan pin lies near where you walk. pa-vag-forbi/<mapId>.
export function PaVagForbi({ rest }: { rest: string[] }) {
  const [mapId] = rest;
  if (mapId) return <ListedMap id={mapId} />;
  return <Nearby />;
}

// The position survives only moves inside the branch (list -> map -> back), SPEC §6. Leaving it forgets the position.
// Checked after unmount, when the hash already shows where the user went.
function useForgetOnLeave() {
  useEffect(
    () => () => {
      if (!staysInBranch(window.location.hash, FORBI_PATH)) lastPosition = null;
    },
    [],
  );
}

function ListedMap({ id }: { id: string }) {
  useForgetOnLeave();
  return <KartDetail id={id} />;
}

function Nearby() {
  useRestoreScroll(FORBI_PATH.slice(1));
  const { state, retry } = useJson<ListItem[]>('kartor.json');
  const { following, start, stop } = useFollowPosition();
  const canLocate = profile.features.geolocation && 'geolocation' in navigator;

  useEffect(() => {
    if (following.step === 'found') lastPosition = { lat: following.lat, lon: following.lon };
  }, [following]);

  useForgetOnLeave();

  const position = following.step === 'found' ? following : lastPosition;
  const active = following.step === 'locating' || following.step === 'found';

  return (
    <section>
      <p>{t('forbi.intro')}</p>
      {canLocate ? (
        <div className="har-position">
          <button type="button" className="action-button" onClick={active ? stop : start}>
            {active ? t('forbi.stop') : t('forbi.follow')}
          </button>
          <p role="status" className="har-status">
            {following.step === 'locating' && t('fotter.locating')}
            {following.step === 'error' && t(following.message)}
          </p>
        </div>
      ) : (
        <p>{t('fotter.noGeolocation')}</p>
      )}
      {position && (
        <LoadState state={state} retry={retry}>
          {(items) => <NearbyList items={items} position={position} />}
        </LoadState>
      )}
    </section>
  );
}

function NearbyList({ items, position }: { items: ListItem[]; position: { lat: number; lon: number } }) {
  const near = nearbyMaps(items, position, NEAR_M);
  const list = near.length > 0 ? near : nearbyMaps(items, position, FAR_M);
  const radius = near.length > 0 ? NEAR_M : FAR_M;
  return (
    <>
      <p role="status">
        {list.length === 0
          ? t('forbi.none', { metres: FAR_M })
          : near.length === 0
            ? t('forbi.wider', { near: NEAR_M, far: FAR_M })
            : t(list.length === 1 ? 'forbi.count.one' : 'forbi.count', { count: list.length, metres: radius })}
      </p>
      <ul className="map-list">
        {list.map(({ item, metres }) => (
          <MapRow key={item.id} item={item} base={FORBI_PATH} note={t('forbi.distance', { metres })} />
        ))}
      </ul>
    </>
  );
}
