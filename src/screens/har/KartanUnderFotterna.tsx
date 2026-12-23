import { LoadState } from '../../data/LoadState';
import { useJson } from '../../data/useJson';
import { t } from '../../i18n/t';
import { useRestoreScroll } from '../../nav/screenMemory';
import type { GeorefIndexEntry, ListItem } from '../../types';
import { MapRow } from '../arkivet/MapRow';
import { FotterMap } from './FotterMap';

export const FOTTER_PATH = '/har/kartan-under-fotterna';

// Kartan under fötterna (step 9, GRIND 7 path B1): pick a georeferenced map, then see your own position on it.
// kartan-under-fotterna/<mapId>. Only the map id is in the route, never the position.
export function KartanUnderFotterna({ rest }: { rest: string[] }) {
  const georef = useJson<GeorefIndexEntry[]>('georef/index.json');
  const maps = useJson<ListItem[]>('kartor.json');
  const [mapId] = rest;
  return (
    <LoadState state={georef.state} retry={georef.retry}>
      {(entries) => (
        <LoadState state={maps.state} retry={maps.retry}>
          {(all) => {
            const items = entries
              .map((e) => all.find((m) => m.id === e.mapId))
              .filter((m): m is ListItem => m !== undefined);
            if (!mapId) return <MapList items={items} entries={entries} />;
            const item = items.find((m) => String(m.id) === mapId);
            return item ? <FotterMap item={item} /> : <p>{t('fotter.notFound')}</p>;
          }}
        </LoadState>
      )}
    </LoadState>
  );
}

function MapList({ items, entries }: { items: ListItem[]; entries: GeorefIndexEntry[] }) {
  useRestoreScroll(FOTTER_PATH.slice(1));
  return (
    <section>
      <p>{t('fotter.intro')}</p>
      <h2>{t('fotter.choose')}</h2>
      <ul className="map-list">
        {items.map((item) => (
          <MapRow
            key={item.id}
            item={item}
            base={FOTTER_PATH}
            note={t('fotter.points', { count: entries.find((e) => e.mapId === item.id)?.pointCount ?? 0 })}
          />
        ))}
      </ul>
    </section>
  );
}
