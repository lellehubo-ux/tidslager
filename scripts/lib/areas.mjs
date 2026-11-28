// Area patterns for v1 (BYGGSEKVENS steg 1). Matched as Unicode whole words against
// titel, sokord, plats_kvarter, plats_ovriga and beskrivning. A post can belong to several areas.
// Place names end in \p{L}* so that definite forms, genitives and compounds count as the same
// place ("Riddarholmen", "Östermalms", "Södermalmstorg"). Decided at GRIND 2 (2026-11-27).
import { wholeWordPattern } from './whole-word.mjs';

const L = '\\p{L}*';

export const AREAS = [
  {
    id: 'gamla-stan',
    name: 'Gamla stan',
    pattern: `gamla stan${L}|staden mellan broarna|stadsholmen${L}|riddarholm${L}`,
  },
  {
    id: 'sodermalm',
    name: 'Södermalm',
    pattern: `södermalm${L}|katarina (församling|kyrka|kyrkogård|berget|hissen|bangata)|katarinavägen${L}|katarinahissen${L}|maria församling|maria magdalena|slussen${L}|mariaberget${L}`,
  },
  {
    id: 'ostermalm',
    name: 'Östermalm',
    pattern: `östermalm${L}|ladugårdsland${L}|ladugårdsgärde${L}|hedvig eleonora`,
  },
  {
    id: 'city',
    name: 'City',
    pattern: `norrmalm${L}|klara (församling|kyrka|sjö|strand|vattugränd|norra kyrkogata|södra kyrkogata)|klarabergs${L}|klarakvarteren|stockholm city|cityomr${L}|citykärn${L}|cityomvandl${L}|citysaner${L}|jakobs (kyrka|torg|gata|kyrkogård)|jakobsgatan${L}|s:t jakob|adolf fredrik${L}|brunkeberg${L}|hötorg${L}`,
  },
];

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
