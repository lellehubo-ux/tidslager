// Writes theme tokens and the profile's text scale as CSS custom properties.
// The dark theme is used only when the profile allows it and the system prefers it.
// The profile's look picks the token group in `looks`: plain (enkel, unchanged since enkel-v1.0) or premium (standard).
import tokens from './tokens.json';
import type { Profile } from '../types';

type ColorTokens = Record<string, string>;
type Look = NonNullable<Profile['look']>;

export function lookOf(profile: Pick<Profile, 'look'>): Look {
  return profile.look ?? 'plain';
}

const DARK_QUERY = '(prefers-color-scheme: dark)';

export function resolveColors(profile: Profile, prefersDark: boolean): ColorTokens {
  const group = tokens.looks[lookOf(profile)];
  return profile.features.darkTheme && prefersDark ? group.dark : group.light;
}

function toCssName(key: string): string {
  return `--color-${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`;
}

function writeColors(root: HTMLElement, colors: ColorTokens, dark: boolean): void {
  for (const [key, value] of Object.entries(colors)) root.style.setProperty(toCssName(key), value);
  const themeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (themeColor) themeColor.content = colors.paper ?? '';
  root.style.colorScheme = dark ? 'dark' : 'light';
}

// Colours the browser chrome (status bar, Android task switcher). The premium Home uses the map table colour
// while the hero is on screen and hands back paper afterwards (DESIGN-V2 §6.3).
export function setChromeColor(color: string): void {
  const themeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (themeColor) themeColor.content = color;
}

// Applies the theme now and again whenever the system theme changes. Returns a cleanup function.
export function applyTheme(root: HTMLElement, profile: Profile): () => void {
  const media = window.matchMedia(DARK_QUERY);
  const apply = () => {
    const colors = resolveColors(profile, media.matches);
    writeColors(root, colors, colors === tokens.looks[lookOf(profile)].dark);
  };
  const group = tokens.looks[lookOf(profile)];

  // Premium styles in premium.css apply only under this attribute, so the plain look keeps every rule it had.
  root.dataset.look = lookOf(profile);
  root.style.setProperty('--font-family', tokens.fontFamily);
  root.style.setProperty('--font-size-base', group.fontSizeBase);
  root.style.setProperty('--radius', group.radius);
  root.style.setProperty('--text-scale', String(profile.textScale));
  root.style.setProperty('--touch-target', profile.navigation === 'big-buttons' ? tokens.touchTarget.enkel : tokens.touchTarget.standard);
  apply();

  media.addEventListener('change', apply);
  return () => media.removeEventListener('change', apply);
}
