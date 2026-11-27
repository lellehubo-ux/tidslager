// Area patterns for v1 (BYGGSEKVENS steg 1). Matched as Unicode whole words against
// titel, sokord, plats_kvarter, plats_ovriga and beskrivning. A post can belong to several areas.
// Entries ending in \p{L}* are deliberate stems (e.g. "cityomr" -> "cityområdet").
import { wholeWordPattern } from './whole-word.mjs';

export const AREAS = [
  {
    id: 'gamla-stan',
    name: 'Gamla stan',
    pattern: 'gamla stan|staden mellan broarna|stadsholmen|riddarholm',
  },
  {
    id: 'sodermalm',
    name: 'Södermalm',
    pattern:
      'södermalm|katarina (församling|kyrka|kyrkogård|berget|hissen|bangata)|katarinavägen|katarinahissen|maria församling|maria magdalena|slussen|mariaberget',
  },
  {
    id: 'ostermalm',
    name: 'Östermalm',
    pattern: 'östermalm|ladugårdsland|ladugårdsgärde|hedvig eleonora',
  },
  {
    id: 'city',
    name: 'City',
    pattern:
      'norrmalm|klara (församling|kyrka|sjö|strand|vattugränd|norra kyrkogata|södra kyrkogata)|klarabergs\\p{L}*|klarakvarteren|stockholm city|cityomr\\p{L}*|citykärn\\p{L}*|cityomvandl\\p{L}*|citysaner\\p{L}*|jakobs (kyrka|torg|gata|kyrkogård)|jakobsgatan|s:t jakob|adolf fredrik\\p{L}*|brunkeberg\\p{L}*|hötorg\\p{L}*',
  },
];

// Diagnostics only: prefix matches ("Östermalms", "Södermalmstorg", "Gamla stans") that the strict
// whole-word patterns above miss. Reported at GRIND 2 so Lelle can decide whether to widen them.
export const LOOSE_PATTERNS = {
  'gamla-stan': 'gamla stan|riddarholm|stadsholmen',
  sodermalm: 'södermalm',
  ostermalm: 'östermalm',
  city: 'norrmalm',
};
const LOOSE = Object.entries(LOOSE_PATTERNS).map(([id, source]) => [id, new RegExp(`(?<![\\p{L}\\p{N}])(?:${source})\\p{L}+`, 'iu')]);

/** @returns {string[]} area ids whose names occur only in a longer form (genitive or compound) */
export function looseAreasOf(post) {
  const texts = areaHaystacks(post).filter(Boolean);
  const strict = new Set(areasOf(post));
  return LOOSE.filter(([id, regex]) => !strict.has(id) && texts.some((text) => regex.test(text))).map(([id]) => id);
}

const COMPILED = AREAS.map((area) => ({ ...area, regex: wholeWordPattern(area.pattern) }));

/** Text fields of a raw post that the area patterns are matched against. */
export function areaHaystacks(post) {
  return [post.titel, ...(post.sokord ?? []), ...(post.plats_kvarter ?? []), ...(post.plats_ovriga ?? []), post.beskrivning];
}

/** @returns {string[]} area ids the post belongs to */
export function areasOf(post) {
  const texts = areaHaystacks(post).filter(Boolean);
  return COMPILED.filter(({ regex }) => texts.some((text) => regex.test(text))).map(({ id }) => id);
}
