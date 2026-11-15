// Tidslager data types. Spec v1.0, 2026-11-15.
// Source record shape: one line of data/raw/poster.jsonl (tolka.mjs v2.1).

export interface RawPost {
  id: number;
  url: string;                 // https://stockholmskallan.stockholm.se/post/{id}
  titel: string;
  typ: 'Foto' | 'Text' | 'Karta' | 'Bildkonst' | 'Ritning' | 'Föremål' | 'Film' | 'Ljud' | 'Litteraturtips';
  typ_kod: number;
  institution: string;         // e.g. Stadsarkivet, Stadsmuseet
  upphov: string;              // creator, free text, e.g. "Tillaeus, Petrus"
  tid: string;                 // free text: "1733", "1802 till 1803", "14 oktober 1903", "-"
  plats_kvarter: string[];
  plats_ovriga: string[];
  pa_karta: boolean;           // has a map position on the site; coordinates NOT in data
  sokord: string[];
  beskrivning: string;
  licens: 'CC-BY' | 'CC-BY-NC' | 'CC-BY-NC-ND' | 'Fri/PD' | 'Litteraturtips' | 'Endast visning' | 'Undervisning' | string;
  rattigheter: string;
  bild: string;                // preview image URL
  bild_alt: string;
  huvudfil: string;            // original file URL (image or PDF)
  uppdaterad: string;
}

// ---- Generated catalogue (public/data) ----

export interface Year { from: number | null; to: number | null; label: string } // parsed from tid

export interface Item {
  id: number;
  type: RawPost['typ'];
  title: string;
  year: Year;
  creator: string;
  institution: string;
  licence: string;
  description: string;         // verbatim from beskrivning, may be ''
  thumb: string;
  full: string;
  alt: string;
  sourceUrl: string;
  areas: string[];             // area ids, e.g. 'gamla-stan'
  streets: string[];           // street slugs, whole-word matches only
  blocks: string[];            // kvarter
}

export interface MapMaker { slug: string; name: string; lived?: string; mapIds: number[]; textRef?: string }

export interface Area { id: string; name: string; pattern: string; itemIds: number[] }

export interface StreetIndexEntry { slug: string; name: string; count: number; aliasOf?: string }

// ---- Curated content (content/) ----

export interface DailyStory {
  id: string;
  itemId: number;              // the post shown
  text: string;                // 2–4 lines, facts only from the post or temasida
  sourceUrls: string[];
  approved: boolean;           // Lelle approves before it can be shown
  areas?: string[];
}

// ---- Profiles (profiles/*.json, no personal data) ----

export type ModeId = 'har' | 'da-och-nu' | 'arkivet' | 'mitt-stockholm';
export type BranchId =
  | 'bilder-harifran' | 'kartan-under-fotterna' | 'promenader' | 'pa-vag-forbi'
  | 'tidslinje' | 'tona' | 'forsvunnet'
  | 'kartboken' | 'kartmakarna' | 'kartdetektiven' | 'utskrift'
  | 'mina-gator' | 'slakten' | 'minnen' | 'sparat';

export interface Profile {
  id: 'standard' | 'enkel' | string;
  appName: string;
  modes: Partial<Record<ModeId, BranchId[]>>;
  startScreen: 'dagens';
  textScale: number;           // 1 standard, 1.25 enkel
  navigation: 'bottom-tabs' | 'big-buttons';
  allowedLicences: string[] | 'all';
  editable: boolean;           // false in enkel: no editing of own places
  defaultAreas: string[];
}

// ---- Private, imported on device into IndexedDB (private/*.json, gitignored) ----

export interface MyPlaces { streets: { name: string; yearsLived?: string; note?: string }[] }

export interface FamilyFile {
  source: 'gedcom' | 'manual';
  exportedAt: string;
  persons: Person[];           // deceased only; living persons filtered out before export
}

export interface Person {
  id: string;
  name: string;
  born?: string; died?: string;
  relation?: string;           // e.g. "farfars far", from the recipient's perspective
  places: PersonPlace[];
  note?: string;
}

export interface PersonPlace {
  kind: 'födelse' | 'bostad' | 'arbete' | 'vigsel' | 'död' | 'annat';
  years?: string;
  parish?: string;             // församling, e.g. "Katarina"
  block?: string;              // kvarter
  street?: string;
  address?: string;
  sourceNote?: string;         // e.g. husförhörslängd, rotemansarkivet
}
