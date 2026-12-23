import type { Walk } from '../types';

// Approved walks are bundled at build time; drafts (content/promenader-utkast/) only on the dev server (hard rule 1).
const approved = import.meta.glob<Walk>('../../content/promenader/*.json', { eager: true, import: 'default' });
const drafts = import.meta.env.DEV
  ? import.meta.glob<Walk>('../../content/promenader-utkast/*.json', { eager: true, import: 'default' })
  : {};

export const walks: Walk[] = [...Object.values(approved), ...Object.values(drafts)];
