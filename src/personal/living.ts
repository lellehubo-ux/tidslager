// Living persons never reach the app (SPEC §3, BYGGSEKVENS steg 6). The same rule runs in the export script
// (scripts/slakt-filter.mjs, through Node's type stripping) and again at import on the device.
// Plain TypeScript only (no enums, type-only imports): Node runs this file directly.
import type { Person } from '../types';

// Born after this year without a death date counts as possibly living.
export const LIVING_BORN_AFTER = 1930;

// First four-digit year in a free-text date: "1885", "2 mars 1885", "1885-03-02", "omkring 1885".
export function yearOf(text: string | undefined): number | undefined {
  const match = text?.match(/(?<!\d)(\d{4})(?!\d)/);
  return match ? Number(match[1]) : undefined;
}

// Kept: a known birth year, and either a year of death or a birth year up to LIVING_BORN_AFTER.
// Everyone without a birth year is removed, since nothing shows that they are not alive. A death field without a
// year ("okänt", "lever", "?") does not count as a death (GRIND 5, Måste 1).
export function isKept(person: Pick<Person, 'born' | 'died'>): boolean {
  const born = yearOf(person.born);
  if (born === undefined) return false;
  return yearOf(person.died) !== undefined || born <= LIVING_BORN_AFTER;
}

export function keepDeceased<T extends Pick<Person, 'born' | 'died'>>(persons: T[]): { kept: T[]; removed: number } {
  const kept = persons.filter(isKept);
  return { kept, removed: persons.length - kept.length };
}
