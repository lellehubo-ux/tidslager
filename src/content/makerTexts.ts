import type { MakerText } from '../types';

// Approved maker texts are bundled at build time (content/kartmakare/<slug>.json).
const approved = import.meta.glob<MakerText>('../../content/kartmakare/*.json', { eager: true, import: 'default' });

// Drafts (content/kartmakare-utkast/) exist only in the dev server, so Lelle can read them in place. The condition
// is a build-time constant, so the production bundle never contains unapproved text (Fable steg 4–5, punkt 5).
const drafts = import.meta.env.DEV
  ? import.meta.glob<MakerText>('../../content/kartmakare-utkast/*.json', { eager: true, import: 'default' })
  : {};

const bySlug = new Map([...Object.values(drafts), ...Object.values(approved)].map((text) => [text.slug, text]));

export function makerText(slug: string): MakerText | undefined {
  return bySlug.get(slug);
}
