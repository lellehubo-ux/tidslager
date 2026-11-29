import { tOr } from '../i18n/t';

export const modeLabel = (id: string): string => tOr(`mode.${id}`, id);
export const branchLabel = (id: string): string => tOr(`branch.${id}`, id);

// Home buttons may be a mode or a branch. A branch can have a shorter button label
// than its screen title ("Platser" for "Platsens tidslinje").
export function homeButtonLabel(id: string): string {
  return tOr(`homeButton.${id}`, tOr(`mode.${id}`, branchLabel(id)));
}
