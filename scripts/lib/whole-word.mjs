// Whole-word matching with Unicode lookarounds. Never use \b: it treats å, ä and ö as
// non-word characters and misses names such as "på Östermalm" (SPEC §5).
const BEFORE = '(?<![\\p{L}\\p{N}])';
const AFTER = '(?![\\p{L}\\p{N}])';

export function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Whole-word regex for a literal name. */
export function wholeWord(name) {
  return new RegExp(BEFORE + escapeRegExp(name) + AFTER, 'iu');
}

/** Whole-word regex for a pattern source (alternations allowed). Stems may end in \p{L}*. */
export function wholeWordPattern(source) {
  return new RegExp(`${BEFORE}(?:${source})${AFTER}`, 'iu');
}
