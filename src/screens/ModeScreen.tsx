import { branchLabel } from '../nav/labels';
import { profile } from '../profile';
import type { ModeId } from '../types';

// Lists the branches a mode has in the active profile. Branch screens arrive in steps 3 to 8.
export function ModeScreen({ mode }: { mode: ModeId }) {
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
