// Street extraction from titel, plats_ovriga and beskrivning. Names are whole capitalised words
// ending in a street suffix (optional genitive -s, "Valhallavägens allé"), so "Storabältgatan" is its own street and never counts as "Bältgatan".
// An optional leading word is part of the name ("Birger Jarlsgatan", "Stora Nygatan", "S:t Paulsgatan").
const SUFFIXES = 'gatan|vägen|gränd|torget|backen|plan|bron|kajen';
const PREFIXES = 'S:ta?|Sankt|Stora|Lilla|Norra|Södra|Östra|Västra|Gamla|Nya|Mäster|Birger|Övre|Nedre';
const STREET = new RegExp(
  `(?<![\\p{L}\\p{N}])((?:(?:${PREFIXES})\\s+)?\\p{Lu}[\\p{L}]+(?:${SUFFIXES}))s?(?![\\p{L}\\p{N}])`,
  'gu',
);

// Generic planning words that end in -plan but are not street names.
const NOT_STREETS = new Set(
  ['detaljplan', 'stadsplan', 'generalplan', 'regleringsplan', 'byggnadsplan', 'tomtplan', 'situationsplan', 'översiktsplan', 'förslagsplan', 'ritplan'],
);

export const MIN_STREET_POSTS = 5;

const ASCII = { å: 'a', ä: 'a', ö: 'o', é: 'e', ü: 'u', è: 'e' };

/** Lower-case ascii slug; å/ä/ö become a/a/o. */
export function slugify(name) {
  return name
    .toLowerCase()
    .replace(/[åäöéüè]/g, (ch) => ASCII[ch])
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/** @returns {Map<string, string>} slug -> display name, for one post */
export function streetsOf(post) {
  const texts = [post.titel, ...(post.plats_ovriga ?? []), post.beskrivning].filter(Boolean);
  const found = new Map();
  for (const text of texts) {
    for (const [, matched] of text.matchAll(STREET)) {
      const name = matched.replace(/\s+/g, ' ').replace(/^S:ta?\s/, 'Sankt ');
      if (NOT_STREETS.has(name.toLowerCase())) continue;
      const slug = slugify(name);
      if (!found.has(slug)) found.set(slug, name);
    }
  }
  return found;
}
