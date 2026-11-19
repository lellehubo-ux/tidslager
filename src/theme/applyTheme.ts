// Writes theme tokens and the profile's text scale as CSS custom properties.
// The dark theme is used only when the profile allows it and the system prefers it.
import tokens from './tokens.json';
import type { Profile } from '../types';

export function applyTheme(root: HTMLElement, profile: Profile): void {
  const dark = profile.features.darkTheme && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const colors = dark ? tokens.dark : tokens.light;
  root.style.setProperty('--color-paper', colors.paper);
  root.style.setProperty('--color-ink', colors.ink);
  root.style.setProperty('--font-family', tokens.fontFamily);
  root.style.setProperty('--font-size-base', tokens.fontSizeBase);
  root.style.setProperty('--text-scale', String(profile.textScale));
}
