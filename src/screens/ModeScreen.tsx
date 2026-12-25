import { branchLabel } from '../nav/labels';
import { profile } from '../profile';
import { premium } from '../profile/look';
import type { ModeId } from '../types';
import { ModeOverview } from './mode/ModeOverview';

// Lists the branches a mode has in the active profile. Premium look: "Börja här" and a grouped list.
export function ModeScreen({ mode }: { mode: ModeId }) {
  if (premium) return <ModeOverview mode={mode} />;
  const branches = profile.modes[mode] ?? [];
  return (
    <ul className="mode-cards">
      {branches.map((branch) => (
        <li key={branch}>
          <a href={`#/${mode}/${branch}`}>{branchLabel(branch)}</a>
        </li>
      ))}
    </ul>
  );
}
