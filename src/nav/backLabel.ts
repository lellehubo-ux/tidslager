import { t } from '../i18n/t';
import { branchLabel, modeLabel } from './labels';

// Name of the screen Back leads to (premium look, DESIGN-V2 §1.2): "‹ Här" on a branch root,
// "‹ Kartboken" one level below, "‹ Tillbaka" deeper. `segments` is the current route.
export function backLabel(segments: string[]): string {
  const parent = segments.slice(0, -1);
  if (parent.length === 0) return t('tab.start');
  if (parent.length === 1) return modeLabel(parent[0] ?? '');
  if (parent.length === 2) return branchLabel(parent[1] ?? '');
  return t('nav.back');
}
