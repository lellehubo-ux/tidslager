import type { MakerText } from '../types';

// Curated maker texts are bundled at build time (content/kartmakare/<slug>.json).
const modules = import.meta.glob<MakerText>('../../content/kartmakare/*.json', { eager: true, import: 'default' });

const INCLUDE_DRAFTS = import.meta.env.DEV;

const bySlug = new Map(Object.values(modules).map((text) => [text.slug, text]));

// Production shows approved texts only; dev also shows drafts so Lelle can read them.
export function makerText(slug: string): MakerText | undefined {
  const text = bySlug.get(slug);
  return text && (text.approved || INCLUDE_DRAFTS) ? text : undefined;
}
