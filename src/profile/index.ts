// The active profile, chosen at build time by vite.config.ts (alias @profile).
// Components read capabilities from this object; they never compare profile ids.
import raw from '@profile';
import { assertProfile } from './assertProfile';

export const profile = assertProfile(raw);
