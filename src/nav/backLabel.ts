import { t, tOr } from '../i18n/t';
import { branchLabel, modeLabel } from './labels';

// Name of the screen Back leads to (premium look, DESIGN-V2 §1.2): "‹ Här" on a branch root,
// "‹ Kartboken" one level below, "‹ Tillbaka" deeper. `segments` is the current route. A long name has a short
// form in sv.json (back.short.<id>, e.g. "‹ Tona"), so the label fits the bar instead of being cut off.
export function backLabel(segments: string[]): string {
  const parent = segments.slice(0, -1);
  if (parent.length === 0) return t('tab.start');
  if (parent.length === 1) return tOr(`back.short.${parent[0] ?? ''}`, modeLabel(parent[0] ?? ''));
  if (parent.length === 2) return tOr(`back.short.${parent[1] ?? ''}`, branchLabel(parent[1] ?? ''));
  return t('nav.back');
}
