// Parses the free-text `tid` field (fallback `skapad`) into a Year. `label` is always `tid` verbatim.
const MONTHS = 'januari|februari|mars|april|maj|juni|juli|augusti|september|oktober|november|december';
const DAY_MONTH = new RegExp(`(?<![\\p{L}\\p{N}])\\d{1,2}\\s+(?:${MONTHS})(?![\\p{L}\\p{N}])`, 'giu');
// A year is 1-5 digits; a leading minus counts only at the start or after whitespace ("1900-1950" is a range).
const YEAR = /(?:(?<=^|\s)-)?(?<!\d)\d{1,5}(?!\d)/g;
const MIN_YEAR = -20000;
const MAX_YEAR = 2100;

function yearsIn(text) {
  const cleaned = String(text ?? '').replace(DAY_MONTH, ' ');
  return (cleaned.match(YEAR) ?? []).map(Number).filter((y) => y >= MIN_YEAR && y <= MAX_YEAR);
}

/**
 * @param {string} tid
 * @param {string} [skapad]
 * @returns {{ from: number | null, to: number | null, label: string }}
 */
export function parseYear(tid, skapad = '') {
  const label = String(tid ?? '');
  for (const source of [label, skapad]) {
    const years = yearsIn(source);
    if (years.length > 0) return { from: Math.min(...years), to: Math.max(...years), label };
  }
  return { from: null, to: null, label };
}
