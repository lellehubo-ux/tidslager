// Writes theme tokens and the profile's text scale as CSS custom properties.
// The dark theme is used only when the profile allows it and the system prefers it.
// The profile's look picks the token group: plain (enkel, unchanged since enkel-v1.0) or premium (standard).
import tokens from './tokens.json';
import type { Profile } from '../types';

type ColorTokens = Record<string, string>;

const DARK_QUERY = '(prefers-color-scheme: dark)';

export function resolveColors(profile: Profile, prefersDark: boolean): ColorTokens {
  const dark = profile.features.darkTheme && prefersDark;
  if (profile.look === 'premium') return dark ? tokens.premium.dark : tokens.premium.light;
  return dark ? tokens.dark : tokens.light;
}

function toCssName(key: string): string {
  return `--color-${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`;
}

function writeColors(root: HTMLElement, colors: ColorTokens): void {
  for (const [key, value] of Object.entries(colors)) root.style.setProperty(toCssName(key), value);
  const themeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (themeColor) themeColor.content = colors.paper ?? '';
  root.style.colorScheme = colors === tokens.dark || colors === tokens.premium.dark ? 'dark' : 'light';
}

// Applies the theme now and again whenever the system theme changes. Returns a cleanup function.
export function applyTheme(root: HTMLElement, profile: Profile): () => void {
  const media = window.matchMedia(DARK_QUERY);
  const apply = () => writeColors(root, resolveColors(profile, media.matches));
  const premium = profile.look === 'premium';

  // Premium styles in premium.css apply only under this attribute, so the plain look keeps every rule it had.
  root.dataset.look = premium ? 'premium' : 'plain';
  root.style.setProperty('--font-family', tokens.fontFamily);
  root.style.setProperty('--font-size-base', premium ? tokens.premium.fontSizeBase : tokens.fontSizeBase);
  root.style.setProperty('--radius', premium ? tokens.premium.radius : tokens.radius);
  root.style.setProperty('--text-scale', String(profile.textScale));
  root.style.setProperty('--touch-target', profile.navigation === 'big-buttons' ? tokens.touchTarget.enkel : tokens.touchTarget.standard);
  apply();

  media.addEventListener('change', apply);
  return () => media.removeEventListener('change', apply);
}
