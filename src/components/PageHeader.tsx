import { tOr } from '../i18n/t';
import { BRANCH_NEEDS } from '../nav/featured';
import { branchLabel, modeLabel } from '../nav/labels';
import { useSentinel } from '../nav/AppBar';
import type { BranchId, ModeId } from '../types';
import { ModeIcon } from './icons';
import { NeedsTag } from './NeedsTag';

interface Props {
  kind: 'mode' | 'branch';
  mode: ModeId;
  branch?: BranchId;
}

// Large title of a mode or branch root (premium look, DESIGN-V2 §2.3). A branch shows its mode above the title,
// with the mode's icon, so the user always sees which part of the app they are in.
export function PageHeader({ kind, mode, branch }: Props) {
  const sentinel = useSentinel();
  const isBranch = kind === 'branch' && branch;
  const title = isBranch ? branchLabel(branch) : modeLabel(mode);
  const lead = isBranch ? tOr(`branchLead.${branch}`, '') : tOr(`modeLead.${mode}`, '');
  const needs = isBranch ? BRANCH_NEEDS[branch] : undefined;
  return (
    <header className="page-header" data-kind={kind}>
      {isBranch ? (
        <a className="page-overline" href={`#/${mode}`}>
          <ModeIcon mode={mode} /> {modeLabel(mode)}
        </a>
      ) : (
        <span className="page-mode-icon"><ModeIcon mode={mode} /></span>
      )}
      <h1 className="large-title">{title}</h1>
      {lead && <p className="page-lead">{lead}</p>}
      {needs && <NeedsTag needs={needs} />}
      <div ref={sentinel} className="page-sentinel" aria-hidden="true" />
    </header>
  );
}
