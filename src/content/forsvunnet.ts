import type { VanishedPlace } from '../types';

// Approved places are bundled at build time. Drafts (content/forsvunnet-utkast/) exist only on the dev server,
// so the production bundle never contains unapproved text (hard rule 1), as for Dagens tidsresa.
const approved = import.meta.glob<VanishedPlace>('../../content/forsvunnet/*.json', { eager: true, import: 'default' });
const drafts = import.meta.env.DEV
  ? import.meta.glob<VanishedPlace>('../../content/forsvunnet-utkast/*.json', { eager: true, import: 'default' })
  : {};

export const vanishedPlaces: VanishedPlace[] = [...Object.values(approved), ...Object.values(drafts)].sort((a, b) =>
  a.title.localeCompare(b.title, 'sv'),
);
