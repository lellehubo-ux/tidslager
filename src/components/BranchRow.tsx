import { t, tOr } from '../i18n/t';
import { BRANCH_NEEDS } from '../nav/featured';
import { branchLabel } from '../nav/labels';
import type { BranchId } from '../types';
import { IconChevron, IconDevice, IconLocate, ModeIcon } from './icons';

// One row of a mode's grouped list (premium look, DESIGN-V2 §4): the mode's icon, name, one line on what is there
// and what it uses. No map thumbnail here, since a row has no room for its credit. An unbuilt branch is a quiet row
// without a link.
export function BranchRow({ branch, href, mode, unbuilt = false }: { branch: BranchId; href: string; mode: string; unbuilt?: boolean }) {
  const needs = BRANCH_NEEDS[branch];
  const inner = (
    <>
      <span className="branch-row-icon"><ModeIcon mode={mode} /></span>
      <span className="branch-row-text">
        <span className="branch-row-title">{branchLabel(branch)}</span>
        <span className="branch-row-lead">
          {unbuilt ? null : tOr(`branchLead.${branch}`, '')}
          {needs && !unbuilt && (
            <span className="branch-row-needs">
              {needs === 'location' ? <IconLocate /> : <IconDevice />}
              {needs === 'location' ? t('needs.location') : t('needs.device')}
            </span>
          )}
        </span>
      </span>
      {unbuilt ? (
        <span className="soon-pill">{t('branch.comingSoon')}</span>
      ) : (
        <span className="branch-row-chevron"><IconChevron /></span>
      )}
    </>
  );
  if (unbuilt) {
    return (
      <li aria-disabled="true" className="is-unbuilt">
        <span className="branch-row">{inner}</span>
      </li>
    );
  }
  return (
    <li>
      <a className="branch-row" href={href}>{inner}</a>
    </li>
  );
}
