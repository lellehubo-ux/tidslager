// Mechanical fact check for curated maker texts (hard rule 1), against the generated catalogue rather than the
// raw file: every number and proper-looking word must come from the maker's name, life years or own maps.

const STEM_LENGTH = 5;
// The source itself may always be named.
const ALWAYS_ALLOWED = ['Stockholmskällan'];

/** Capitalised words that do not start a sentence: names, places, institutions. */
function properWords(text) {
  const words = [];
  for (const sentence of text.split(/(?<=[.!?])\s+/u)) {
    const tokens = sentence.match(/[\p{L}\p{N}:-]+/gu) ?? [];
    tokens.slice(1).forEach((token) => {
      if (/^\p{Lu}\p{Ll}/u.test(token)) words.push(token);
    });
  }
  return words;
}

/**
 * @param {{ slug: string, text: string, sourceUrls: string[] }} text
 * @param {{ slug: string, name: string, variants: string[], lived?: string, mapIds: number[] } | undefined} maker
 * @param {Map<number, { id: number, title: string, year: { from: number|null, to: number|null, label: string }, creator: string, institution: string, sourceUrl: string }>} mapsById
 * @returns {string[]} problems, empty when the text passes
 */
export function checkMakerText(text, maker, mapsById) {
  if (!maker) return [`kartmakaren ${text.slug} finns inte i kartmakare.json`];
  const maps = maker.mapIds.map((id) => mapsById.get(id)).filter(Boolean);
  const source = [
    ...ALWAYS_ALLOWED,
    maker.name,
    maker.lived,
    String(maker.mapIds.length),
    ...maker.variants,
    ...maps.flatMap((map) => [map.title, map.year.label, map.year.from, map.year.to, map.creator, map.institution]),
  ]
    .filter((part) => part !== null && part !== undefined)
    .join(' ')
    .toLowerCase();

  const problems = [];
  if (text.text.includes('—')) problems.push('långt tankstreck (—) i texten');
  const ownUrls = new Set(maps.map((map) => map.sourceUrl));
  if (text.sourceUrls.length === 0) problems.push('sourceUrls saknas');
  for (const url of text.sourceUrls) {
    if (!ownUrls.has(url)) problems.push(`${url} är inte en av kartmakarens kartor`);
  }
  for (const number of new Set(text.text.match(/\d+/g) ?? [])) {
    if (!source.includes(number)) problems.push(`talet ${number} finns inte i kartmakarens kartor`);
  }
  for (const word of new Set(properWords(text.text))) {
    if (!source.includes(word.toLowerCase().slice(0, STEM_LENGTH))) {
      problems.push(`ordet "${word}" finns inte i kartmakarens kartor`);
    }
  }
  return problems;
}
