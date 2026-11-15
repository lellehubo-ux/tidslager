// Tidslager data types. Spec v1.1, 2026-11-15.
// Source record shape: one line of data/raw/poster.jsonl (tolka.mjs v2.1).
// RawPost verified against the data 2026-11-15: 28 fields, present in all posts.

export interface RawPost {
  id: number;
  url: string;                 // https://stockholmskallan.stockholm.se/post/{id}
  titel: string;
  typ: 'Foto' | 'Text' | 'Karta' | 'Bildkonst' | 'Ritning' | 'Föremål' | 'Film & rörlig bild' | 'Ljud' | 'Litteraturtips';
  typ_kod: number;
  institution: string;         // e.g. Stadsarkivet, Stadsmuseet
  upphov: string;              // creator, free text, e.g. "Tillaeus, Petrus"
  tid: string;                 // free text: "1733", "1802 till 1803", "14 oktober 1903", "-"
  plats_kvarter: string[];
  plats_ovriga: string[];
  pa_karta: boolean;           // has a map position on the site; coordinates NOT in data
  sokord: string[];
  beskrivning: string;
  licens: 'CC-BY' | 'CC-BY-NC' | 'CC-BY-NC-ND' | 'Fri/PD' | 'Litteraturtips (förlagets rätt)' | 'Endast visning' | 'Undervisning' | string;
  rattigheter: string;
  bild: string;                // preview image URL, always JPG/PNG (about 1024 px for PDF maps)
  bild_alt: string;
  huvudfil: string;            // original file URL: maps are PDF 334, JPG 141, PNG 1
  uppdaterad: string;
  upphov_detalj: string;
  skapad: string;              // creation date, fallback when tid is "-"; differs from tid in 73/476 maps
  utgiven_av: string;
  objekt_id: string;
  fakta: Record<string, string>; // Upphov / Skapad / Utgiven av / Objekt-ID
  kallhanvisning: string;      // citation instruction from the source
  licens_text: string;
  dokument: { url: string; namn: string }[]; // filled for 416/476 maps ("Öppna planen" = PDF)
  nad: string;
}

// ---- Generated catalogue (public/data) ----

export interface Year { from: number | null; to: number | null; label: string } // parsed from tid (fallback skapad); label = tid verbatim

export interface Item {
  id: number;
  type: RawPost['typ'];
  title: string;
  year: Year;
  creator: string;
  institution: string;
  objectId: string;            // objekt_id, required by the source's citation rule
  licence: string;
  description: string;         // verbatim from beskrivning, may be ''
  thumb: string;               // bild
  zoom?: string;               // about 3000 px JPG rendered by scripts/rendera-kartor.mjs (maps only)
  full: string;                // huvudfil, opened as original in a new tab, never in <img>
  fullKind: 'image' | 'pdf' | 'unknown';
  fullBytes?: number;          // from scripts/probe-files.mjs
  alt: string;
  sourceUrl: string;
  areas: string[];             // area ids, e.g. 'gamla-stan'
  streets: string[];           // street slugs, whole-word matches only
  blocks: string[];            // kvarter
}

export interface MapMaker {
  slug: string;
  name: string;
  kind: 'person' | 'institution'; // persons get own pages, institutions go to "Kartverk och kontor"
  variants: string[];          // raw upphov strings merged into this maker
  lived?: string;
  mapIds: number[];
  textRef?: string;
}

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

export interface MakerText {
  slug: string;                // MapMaker.slug
  text: string;                // facts only from posts and temasidor
  sourceUrls: string[];
  approved: boolean;
}

// ---- Profiles (profiles/*.json, no personal data) ----

export type ModeId = 'har' | 'da-och-nu' | 'arkivet' | 'mitt-stockholm';
export type BranchId =
  | 'bilder-harifran' | 'kartan-under-fotterna' | 'promenader' | 'pa-vag-forbi'
  | 'tidslinje' | 'tona' | 'forsvunnet'
  | 'kartboken' | 'kartmakarna' | 'kartdetektiven' | 'utskrift'
  | 'mina-gator' | 'slakten' | 'minnen' | 'sparat';

export type FeatureId = 'geolocation' | 'editOwnPlaces' | 'print' | 'import' | 'darkTheme';

export interface Profile {
  id: 'standard' | 'enkel' | string;
  appName: string;
  modes: Partial<Record<ModeId, BranchId[]>>;
  homeButtons: Array<ModeId | BranchId>; // enkel: ['kartboken','tidslinje','kartmakarna','mitt-stockholm'], standard: []
  features: Record<FeatureId, boolean>;  // enkel: editOwnPlaces false, geolocation false
  startScreen: 'dagens';
  textScale: number;           // 1 standard, 1.25 enkel
  navigation: 'bottom-tabs' | 'big-buttons';
  allowedLicences: string[] | 'all';
  defaultAreas: string[];      // area ids only, never streets or addresses
}

// ---- Private, imported on device into IndexedDB (private/*.json, gitignored) ----

export interface MyPlaces {
  places: MyPlace[];           // streets now; exact addresses and more places may be added later
}

export interface MyPlace {
  id: string;
  kind: 'gata' | 'adress' | 'kvarter' | 'byggnad' | 'plats';
  name: string;                // e.g. "Artillerigatan" or "Artillerigatan 12"
  street?: string;             // street name used for matching
  number?: string;             // house number, for exact addresses
  block?: string;              // kvarter
  parish?: string;             // församling
  years?: string;              // e.g. "1952–1960"
  note?: string;
}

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
  attachments?: Attachment[];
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

export interface Attachment {
  file: string;                // file name in private/bilagor/, imported as a blob
  kind: 'dokument' | 'foto' | 'annat';
  caption?: string;
  sourceNote?: string;
}
