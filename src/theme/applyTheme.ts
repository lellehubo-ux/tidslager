// Writes theme tokens and the profile's text scale as CSS custom properties.
import tokens from './tokens.json';

export function applyTheme(root: HTMLElement, textScale: number): void {
  const dark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const colors = dark ? tokens.dark : tokens.light;
  root.style.setProperty('--color-paper', colors.paper);
  root.style.setProperty('--color-ink', colors.ink);
  root.style.setProperty('--font-family', tokens.fontFamily);
  root.style.setProperty('--font-size-base', tokens.fontSizeBase);
  root.style.setProperty('--text-scale', String(textScale));
}
