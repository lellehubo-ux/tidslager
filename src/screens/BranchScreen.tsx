import { Suspense, lazy } from 'react';
import { t } from '../i18n/t';
import type { BranchId } from '../types';
import { BranchPlaceholder } from './BranchPlaceholder';
import { KartDetail } from './arkivet/KartDetail';
import { Kartboken } from './arkivet/Kartboken';
import { Kartdetektiven } from './arkivet/Kartdetektiven';
import { Utskrift } from './arkivet/Utskrift';
import { INSTITUTIONS_SEGMENT, Institutions, Kartmakarna, MakerPage } from './arkivet/Kartmakarna';
import { DecadeScreen } from './tidslinje/DecadeScreen';
import { ItemScreen } from './tidslinje/ItemScreen';
import { BilderHarifran } from './har/BilderHarifran';
import { KartanUnderFotterna } from './har/KartanUnderFotterna';
import { PaVagForbi } from './har/PaVagForbi';
import { Promenader } from './har/Promenader';
import { Forsvunnet } from './da-och-nu/Forsvunnet';
import { Tona } from './da-och-nu/Tona';
import { MinaGator } from './mitt/MinaGator';
import { Slakten } from './mitt/Slakten';
import { Sparat } from './mitt/Sparat';
import { AreaPicker, DecadeList, isKnownArea } from './tidslinje/Tidslinje';

// Bildarkivet (standard only) is its own chunk: a profile without the branch never downloads it.
const Bildarkivet = lazy(async () => ({ default: (await import('./arkivet/Bildarkivet')).Bildarkivet }));

// Picks the screen for a branch. `rest` is what follows the branch in the route, e.g. a map id or a maker slug.
export function BranchScreen({ branch, rest }: { branch: BranchId; rest: string[] }) {
  const [detail] = rest;
  switch (branch) {
    case 'kartboken':
      return detail ? <KartDetail id={detail} /> : <Kartboken />;
    case 'bildarkivet':
      return (
        <Suspense fallback={<p role="status">{t('data.loading')}</p>}>
          <Bildarkivet rest={rest} />
        </Suspense>
      );
    case 'kartdetektiven':
      return <Kartdetektiven />;
    case 'utskrift':
      return <Utskrift rest={rest} />;
    case 'kartmakarna':
      if (!detail) return <Kartmakarna />;
      // A map opened from a maker page lives under it, so Back returns to that page: kartmakarna/<slug>/<mapId>.
      if (rest[1]) return <KartDetail id={rest[1]} />;
      return detail === INSTITUTIONS_SEGMENT ? <Institutions /> : <MakerPage slug={detail} />;
    case 'tidslinje': {
      // tidslinje/<area>/<decade>/<itemId>: each level is its own screen, so Back walks up one step.
      const [area, decade, itemId] = rest;
      if (!area) return <AreaPicker />;
      if (!isKnownArea(area)) return <p>{t('tidslinje.notFound')}</p>;
      if (!decade) return <DecadeList area={area} />;
      // The key gives each decade a fresh screen state ("Visa fler" pages) when moving to the next decade.
      if (!itemId) return <DecadeScreen key={`${area}/${decade}`} area={area} decade={decade} />;
      return <ItemScreen area={area} decade={decade} id={itemId} />;
    }
    case 'bilder-harifran':
      return <BilderHarifran rest={rest} />;
    case 'kartan-under-fotterna':
      return <KartanUnderFotterna rest={rest} />;
    case 'promenader':
      return <Promenader rest={rest} />;
    case 'pa-vag-forbi':
      return <PaVagForbi rest={rest} />;
    case 'forsvunnet':
      return <Forsvunnet rest={rest} />;
    case 'tona':
      return <Tona rest={rest} />;
    case 'mina-gator':
      return <MinaGator rest={rest} />;
    case 'slakten':
      return <Slakten rest={rest} />;
    case 'sparat':
      return <Sparat />;
    default:
      return <BranchPlaceholder />;
  }
}
