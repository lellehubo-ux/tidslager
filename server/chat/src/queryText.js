// Small text helpers for catalogue search: normalising, stop words, years and decades.

// Lower case, Swedish letters folded to a, o (as the street slugs are), punctuation to spaces.
export function norm(text) {
  return String(text)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const STOP = new Set(
  'och att det som en ett den har hade var vad vem hur nar dar har med for fran till pa i av om de du jag ni vi kan finns fanns visa vilka vilken vilket nagon nagot nagra fler mer mest alla eller men inte bara sa sen efter innan under over kring runt stockholm stockholms karta kartor bild bilder foto fotot fotografier beratta om tiden ar aret talet'
    .split(' '),
);

/**
 * @typedef {{text: string, words: string[], range: {from: number, to: number} | null,
 *   withoutWords: (drop: string[]) => ParsedQuery}} ParsedQuery
 */

/** @returns {ParsedQuery} */
export function parseQuery(query) {
  const raw = String(query ?? '');
  const range = yearRange(raw);
  const text = norm(raw);
  const words = text.split(' ').filter((w) => w.length >= 3 && !STOP.has(w) && !/^\d+$/.test(w));
  return build(text, words, range);
}

function build(text, words, range) {
  return {
    text,
    words,
    range,
    withoutWords: (drop) => build(text, words.filter((w) => !drop.includes(w)), range),
  };
}

// "1700-talet" → 1700–1799, "1880-talet" → 1880–1889, "1750" → 1750, "1750 till 1800" → 1750–1800.
export function yearRange(raw) {
  const century = /\b(1[0-9])00-tal/i.exec(raw);
  if (century) return { from: Number(century[1]) * 100, to: Number(century[1]) * 100 + 99 };
  const decade = /\b(1[0-9]{2}|20[0-2])0-tal/i.exec(raw);
  if (decade) return { from: Number(decade[1]) * 10, to: Number(decade[1]) * 10 + 9 };
  const years = [...raw.matchAll(/\b(1[0-9]{3}|20[0-2][0-9])\b/g)].map((m) => Number(m[1]));
  if (years.length === 0) return null;
  return { from: Math.min(...years), to: Math.max(...years) };
}

export function yearsOverlap(year, range) {
  const from = Number(year.from);
  const to = Number(year.to ?? year.from);
  if (!Number.isFinite(from) || !Number.isFinite(to)) return false;
  return from <= range.to && to >= range.from;
}

/** Number of query words found in the text (as word prefixes, so "slott" finds "slottet"). */
export function scoreText(words, text) {
  const haystack = ` ${norm(text)}`;
  let score = 0;
  for (const w of words) if (haystack.includes(` ${w}`)) score += 1;
  return score;
}
