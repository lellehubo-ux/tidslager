import type { ReactNode } from 'react';
import { LoadState } from '../../data/LoadState';
import { useJson } from '../../data/useJson';
import { t } from '../../i18n/t';
import { usePrivateData } from '../../personal/usePrivateData';
import type { FamilyFile, ListItem, MyPlaces, StreetIndexEntry } from '../../types';

// The data imported on this device. A failed read says so and offers a retry (enkel: no silent failures).
export function PrivateLoad({ children }: { children: (data: { family?: FamilyFile; places?: MyPlaces }) => ReactNode }) {
  const { state, retry } = usePrivateData();
  if (state.status === 'loading') return <p role="status">{t('data.loading')}</p>;
  if (state.status === 'error') {
    return (
      <div className="image-error" role="alert">
        <p>{t('private.error')}</p>
        <button type="button" className="action-button" onClick={retry}>
          {t('action.retry')}
        </button>
      </div>
    );
  }
  return <>{children(state)}</>;
}

// The street index and the map list (both precached) that private places are matched against.
export function CatalogueLoad({ children }: { children: (streets: StreetIndexEntry[], maps: ListItem[]) => ReactNode }) {
  const streets = useJson<StreetIndexEntry[]>('gator/index.json');
  const maps = useJson<ListItem[]>('kartor.json');
  return (
    <LoadState state={streets.state} retry={streets.retry}>
      {(streetIndex) => (
        <LoadState state={maps.state} retry={maps.retry}>
          {(mapList) => children(streetIndex, mapList)}
        </LoadState>
      )}
    </LoadState>
  );
}
