// Reads the private import files leniently: Lelle may fill the template by hand, so a missing optional field
// is fine and a person without a name is skipped. Nothing here logs or returns content beyond the cleaned file.
import type { Attachment, FamilyFile, MyPlace, MyPlaces, Person, PersonPlace } from '../types';
// Explicit .ts extension: scripts/slakt-filter.mjs runs this file directly in Node (type stripping).
import { keepDeceased } from './living.ts';

export type ImportKind = 'family' | 'places';

export interface FamilyResult {
  kind: 'family';
  file: FamilyFile;
  removed: number;  // living or without birth year
  skipped: number;  // entries without a name
}

export interface PlacesResult {
  kind: 'places';
  file: MyPlaces;
  skipped: number;
}

const PLACE_KINDS: PersonPlace['kind'][] = ['födelse', 'bostad', 'arbete', 'vigsel', 'död', 'annat'];
const MY_PLACE_KINDS: MyPlace['kind'][] = ['gata', 'adress', 'kvarter', 'byggnad', 'plats'];
const ATTACHMENT_KINDS: Attachment['kind'][] = ['dokument', 'foto', 'annat'];

type Loose = Record<string, unknown>;

const isObject = (value: unknown): value is Loose => typeof value === 'object' && value !== null && !Array.isArray(value);

const text = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() !== '' ? value.trim() : typeof value === 'number' ? String(value) : undefined;

const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

function oneOf<T extends string>(value: unknown, allowed: T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

// Drops undefined fields so the stored object stays small and clean.
function compact<T extends object>(value: T): T {
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined)) as T;
}

export function detectKind(json: unknown): ImportKind | undefined {
  if (isObject(json) && Array.isArray(json.persons)) return 'family';
  if (isObject(json) && Array.isArray(json.places)) return 'places';
  return undefined;
}

function personPlace(raw: unknown): PersonPlace | undefined {
  if (!isObject(raw)) return undefined;
  const place = compact<PersonPlace>({
    kind: oneOf(raw.kind, PLACE_KINDS, 'annat'),
    years: text(raw.years),
    parish: text(raw.parish),
    block: text(raw.block),
    street: text(raw.street),
    address: text(raw.address),
    sourceNote: text(raw.sourceNote),
  });
  // A place needs something to show besides its kind.
  return place.years || place.parish || place.block || place.street || place.address ? place : undefined;
}

function attachment(raw: unknown): Attachment | undefined {
  if (!isObject(raw) || !text(raw.file)) return undefined;
  return compact<Attachment>({
    // Only the file name counts: attachments are stored under the name the file picker gives.
    file: text(raw.file)!.split(/[\\/]/).pop()!,
    kind: oneOf(raw.kind, ATTACHMENT_KINDS, 'annat'),
    caption: text(raw.caption),
    sourceNote: text(raw.sourceNote),
  });
}

function person(raw: unknown, index: number): Person | undefined {
  if (!isObject(raw) || !text(raw.name)) return undefined;
  const attachments = list(raw.attachments).map(attachment).filter((a): a is Attachment => a !== undefined);
  return compact<Person>({
    id: text(raw.id) ?? `p${index + 1}`,
    name: text(raw.name)!,
    born: text(raw.born),
    died: text(raw.died),
    relation: text(raw.relation),
    places: list(raw.places).map(personPlace).filter((p): p is PersonPlace => p !== undefined),
    attachments: attachments.length > 0 ? attachments : undefined,
    note: text(raw.note),
  });
}

export function parseFamily(json: Loose): FamilyResult {
  const raw = list(json.persons);
  const named = raw.map(person).filter((p): p is Person => p !== undefined);
  const { kept, removed } = keepDeceased(named);
  return {
    kind: 'family',
    file: {
      source: json.source === 'gedcom' ? 'gedcom' : 'manual',
      exportedAt: text(json.exportedAt) ?? '',
      persons: uniqueIds(kept),
    },
    removed,
    skipped: raw.length - named.length,
  };
}

function myPlace(raw: unknown, index: number): MyPlace | undefined {
  if (!isObject(raw) || !text(raw.name)) return undefined;
  return compact<MyPlace>({
    id: text(raw.id) ?? `plats${index + 1}`,
    kind: oneOf(raw.kind, MY_PLACE_KINDS, 'gata'),
    name: text(raw.name)!,
    street: text(raw.street),
    number: text(raw.number),
    block: text(raw.block),
    parish: text(raw.parish),
    years: text(raw.years),
    note: text(raw.note),
  });
}

export function parsePlaces(json: Loose): PlacesResult {
  const raw = list(json.places);
  const places = raw.map(myPlace).filter((p): p is MyPlace => p !== undefined);
  return { kind: 'places', file: { places: uniqueIds(places) }, skipped: raw.length - places.length };
}

export function parseImport(json: unknown): FamilyResult | PlacesResult | undefined {
  const kind = detectKind(json);
  if (kind === 'family') return parseFamily(json as Loose);
  if (kind === 'places') return parsePlaces(json as Loose);
  return undefined;
}

// Ids are used in routes, so two entries with the same id would hide one of them.
function uniqueIds<T extends { id: string }>(entries: T[]): T[] {
  const seen = new Set<string>();
  return entries.map((entry) => {
    let id = entry.id;
    for (let n = 2; seen.has(id); n += 1) id = `${entry.id}-${n}`;
    seen.add(id);
    return { ...entry, id };
  });
}

// Attachment file names the family file mentions.
export function attachmentFiles(file: FamilyFile): string[] {
  return [...new Set(file.persons.flatMap((p) => (p.attachments ?? []).map((a) => a.file)))];
}
