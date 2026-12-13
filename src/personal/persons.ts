// Person list helpers for Släkten: order, search and the life span line. Pure functions.
import type { Person } from '../types';
import { yearOf } from './living';
import type { YearRange } from './places';

// A search field appears only when the list is longer than this (SPEC §3).
export const SEARCH_FROM = 20;

// Oldest first; persons without a year last; then by name.
export function sortPersons(persons: Person[]): Person[] {
  return [...persons].sort((a, b) => {
    const ya = yearOf(a.born) ?? Infinity;
    const yb = yearOf(b.born) ?? Infinity;
    return ya === yb ? a.name.localeCompare(b.name, 'sv') : ya - yb;
  });
}

const fold = (text: string): string => text.toLocaleLowerCase('sv').replace(/\s+/g, ' ').trim();

// Every word of the query must appear in the name or the relation ("anna kat" finds "Anna Katarina Ek").
export function filterPersons(persons: Person[], query: string): Person[] {
  const words = fold(query).split(' ').filter(Boolean);
  if (words.length === 0) return persons;
  return persons.filter((person) => {
    const haystack = fold(`${person.name} ${person.relation ?? ''}`);
    return words.every((word) => haystack.includes(word));
  });
}

// "1880–1950", "1880–", or "" when nothing is known. Dates are shown as given.
export function lifespan(person: Pick<Person, 'born' | 'died'>): string {
  if (!person.born && !person.died) return '';
  return `${person.born ?? ''}–${person.died ?? ''}`;
}

// The years a person lived, for picking maps from the time when a place has no years of its own.
export function lifeRange(person: Pick<Person, 'born' | 'died'>): YearRange | undefined {
  const born = yearOf(person.born);
  if (born === undefined) return undefined;
  return { from: born, to: yearOf(person.died) ?? born };
}
