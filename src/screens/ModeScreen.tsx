import { FeatureCards } from '../components/FeatureCards';
import { branchLabel } from '../nav/labels';
import { profile } from '../profile';
import { premium } from '../profile/look';
import type { ModeId } from '../types';

// Lists the branches a mode has in the active profile. Premium look: picture cards with one line each.
export function ModeScreen({ mode }: { mode: ModeId }) {
  const branches = profile.modes[mode] ?? [];
  if (premium) {
    return (
      <FeatureCards
        cards={branches.map((branch) => ({
          id: branch,
          href: `#/${mode}/${branch}`,
          title: branchLabel(branch),
          leadKey: `branchLead.${branch}`,
        }))}
      />
    );
  }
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
