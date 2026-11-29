import type { BranchId } from '../types';
import { BranchPlaceholder } from './BranchPlaceholder';
import { KartDetail } from './arkivet/KartDetail';
import { Kartboken } from './arkivet/Kartboken';
import { INSTITUTIONS_SEGMENT, Institutions, Kartmakarna, MakerPage } from './arkivet/Kartmakarna';

// Picks the screen for a branch. `rest` is what follows the branch in the route, e.g. a map id or a maker slug.
export function BranchScreen({ branch, rest }: { branch: BranchId; rest: string[] }) {
  const [detail] = rest;
  switch (branch) {
    case 'kartboken':
      return detail ? <KartDetail id={detail} /> : <Kartboken />;
    case 'kartmakarna':
      if (!detail) return <Kartmakarna />;
      // A map opened from a maker page lives under it, so Back returns to that page: kartmakarna/<slug>/<mapId>.
      if (rest[1]) return <KartDetail id={rest[1]} />;
      return detail === INSTITUTIONS_SEGMENT ? <Institutions /> : <MakerPage slug={detail} />;
    default:
      return <BranchPlaceholder />;
  }
}
