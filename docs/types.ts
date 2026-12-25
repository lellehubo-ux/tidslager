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
  made?: number;               // maps only: first year in skapad, set only when it differs from year.from (a later copy)
  creator: string;
  institution: string;
  objectId: string;            // objekt_id, required by the source's citation rule
  licence: string;
  description: string;         // verbatim from beskrivning, may be ''
  thumb: string;               // bild
  zoom?: string;               // file name "<id>.jpg" of the ~3000 px JPG from scripts/rendera-kartor.mjs (maps only); the host base URL is configured once in src/, never stored in the catalogue
  full: string;                // huvudfil, opened as original in a new tab, never in <img>
  fullKind: 'image' | 'pdf' | 'unknown';
  fullBytes?: number;          // from scripts/probe-files.mjs
  fullDead?: boolean;          // probe answered something other than 200: no "open original", no zoom image
  alt: string;
  sourceUrl: string;
  pins?: { lat: number; lon: number }[]; // maps only: Stockholmskällan's own geotags (getmappin, EPSG:3011 -> WGS84), approximate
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

// kartor/<id>.json: the item plus the fields the source's citation rule and rights text need.
export interface MapDetail extends Item {
  citation: string;            // kallhanvisning
  rights: string;              // rattigheter
  licenceText: string;         // licens_text
  documents: { url: string; name: string }[];
  keywords: string[];          // sokord
  places: string[];            // plats_ovriga
  madeAt: string;              // skapad
  publishedBy: string;         // utgiven_av
  updated: string;             // uppdaterad
}

// List files (kartor.json, omraden/*, gator/*) carry items without description (SPEC §5).
export type ListItem = Omit<Item, 'description'>;

// omraden/<id>/index.json. Posts without a parsable year sit in the decade 'okand'.
export interface AreaIndex {
  id: string;
  name: string;
  pattern: string;
  total: number;
  decades: { decade: string; count: number; files: string[] }[]; // files relative to the area folder
}

// Long lists are split into pages under 400 KB: the first file holds `pages` (names of the others,
// "<name>-2.json" ...), the other files hold only `items`.
export interface PagedList {
  items: ListItem[];
  pages?: string[];            // first file only
}
export type DecadeList = PagedList & { decade: string };               // omraden/<id>/<decade>.json
export type StreetList = PagedList & { slug: string; name: string; count: number }; // gator/<slug>.json

// bilder/index.json (Bildarkivet, scripts/build-bilder.mjs): every Foto, Bildkonst and Ritning with an image and a
// licence. Repeated strings live once here; rows point at them by position. Decades oldest first, 'okand' last.
export interface PictureIndex {
  total: number;
  thumbBase: string;           // prefix removed from row thumbs that start with it
  sourceBase: string;          // sourceUrl = sourceBase + id unless the row carries its own
  areas: string[];             // area ids in bit order of PictureRow[11]
  types: string[];
  creators: string[];
  institutions: string[];
  licences: string[];
  decades: { decade: string; count: number; areas: number[]; files: string[] }[]; // areas: count per area id
}

// One picture in bilder/<decade>.json (PagedList shape, `items` are rows):
// [id, title, tid (verbatim), from, to, type, creator, institution, licence, thumb, objectId, areaMask,
//  full?, alt?, sourceUrl?]. Index fields point into PictureIndex; optional slots are 0 or '' when empty.
export type PictureRow = [
  number, string, string, number | null, number | null, number, number, number, number, string, string, number,
  (string | 0)?, string?, (string | 0)?,
];
export interface PictureFile { decade?: string; items: PictureRow[]; pages?: string[] }

// texter/<bucket>.json (scripts/build-texter.mjs, provisional, BESLUT 2026-12-25): the source's own text for
// pictures, which list files leave out. Keyed by post id; bucket = Math.floor(id / 500). Only posts with text.
export interface ItemText {
  d?: string;                  // beskrivning, verbatim (trimmed)
  p?: string[];                // plats_ovriga then plats_kvarter, deduplicated
}
export type TextBucket = Record<string, ItemText>;

/** @deprecated Replaced by AreaIndex; the catalogue does not list item ids per area. */
export interface Area { id: string; name: string; pattern: string; itemIds: number[] }

export interface StreetIndexEntry { slug: string; name: string; count: number; aliasOf?: string }

// ---- Georeferencing (public/data/georef/, step 9, GRIND 7 path B1) ----

// georef/index.json: maps that have control points, in the order the picker shows them.
export interface GeorefIndexEntry { mapId: number; pointCount: number } // title, year etc. come from kartor.json

// georef/<mapId>.json. Pixels are in the zoom image (data/zoom/<mapId>.jpg); the transform is fitted
// on the device from the points (src/georef), so accuracy is always computed, never stored.
export interface GeorefFile {
  mapId: number;
  image: { width: number; height: number };
  method?: 'helmert' | 'affine' | 'polynomial'; // omitted = automatic by point count
  points: GeorefPoint[];
  updated: string;             // YYYY-MM-DD
}

export interface GeorefPoint {
  name: string;                // landmark as it appears in both the map and today, e.g. "Katarina kyrka"
  px: number; py: number;
  lat: number; lon: number;
  source: string;              // where lat/lon come from, e.g. "OSM way/37079169"; never the city's map layers
  mapLabel?: string;           // text on the historical map that identifies the spot, e.g. "St Catharina Kyrka"
  // mapLabel is optional for a point set on a map symbol (statue, obelisk, church cross) that stands where the map's
  // own text places it, e.g. Gustav Vasa's statue on Riddarhustorget. A point is not used when the nearest label
  // names something else (the Oxenstierna point on 31557 sat by "HERCULES" and was removed). BESLUT 2026-12-25.
}

// ---- Curated content (content/) ----

export interface DailyStory {
  id: string;
  itemId: number;              // the post shown
  text: string;                // 2–4 lines, facts only from the post or temasida
  sourceUrls: string[];
  approved: boolean;           // Lelle approves before it can be shown
  areas?: string[];
}

// content/forsvunnet/ (approved) and content/forsvunnet-utkast/ (drafts, dev server only): Försvunnet Stockholm.
export interface VanishedPlace {
  id: string;
  title: string;               // the place, e.g. "Fatburssjön"
  itemIds: number[];           // pictures and maps of it; facts in `text` come only from these posts
  text: string;                // 2–4 sentences
  sourceUrls: string[];        // the posts' urls, same order as itemIds
  approved: boolean;           // Lelle approves before it is shown
  onMap?: { mapId: number; px: number; py: number; mapLabel: string }; // where the place is drawn on a georeferenced map, by its own label
}

// content/promenader/ (approved) and content/promenader-utkast/ (drafts, dev server only): Promenader.
export interface Walk {
  id: string;
  title: string;
  mapId: number;               // a georeferenced map (public/data/georef/<mapId>.json) the stops are pinned on
  stops: WalkStop[];           // in walking order
  approved: boolean;
}

export interface WalkStop {
  name: string;
  itemId: number;              // the picture shown; facts in `text` come only from this post
  text: string;                // 2–4 sentences
  sourceUrl: string;
  px: number; py: number;      // on the walk's map, where the map's own label names the place
  mapLabel: string;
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
  | 'kartboken' | 'bildarkivet' | 'kartmakarna' | 'kartdetektiven' | 'utskrift'
  | 'mina-gator' | 'slakten' | 'minnen' | 'sparat';

export type FeatureId = 'geolocation' | 'editOwnPlaces' | 'print' | 'import' | 'darkTheme' | 'externalLinksInNewTab';
// Features added after enkel-v1.0 was frozen: optional, so profiles/enkel.json stays untouched; missing = off.
// share: "Dela" on maps and pictures (UX review 24). mapPins: Mitt Stockholm lists catalogue maps whose
// Stockholmskällan pin lies near an own place. chat: "Fråga", answers compiled by AI from catalogue (and optional web)
// search results via server/chat (BESLUT 2026-12-25). All standard only.
export type OptionalFeatureId = 'share' | 'mapPins' | 'chat';

export interface Profile {
  id: 'standard' | 'enkel' | string;
  appName: string;
  description: string;         // manifest and <meta name="description">
  icon: string;                // base name of the icon files in public/: <icon>.svg, <icon>-180.png (apple-touch-icon), <icon>-192.png, <icon>-512.png
  modes: Partial<Record<ModeId, BranchId[]>>;
  homeButtons: Array<ModeId | BranchId>; // enkel: ['kartboken','tidslinje','kartmakarna','mitt-stockholm'], standard: []
  features: Record<FeatureId, boolean> & Partial<Record<OptionalFeatureId, boolean>>; // enkel: editOwnPlaces false, geolocation false
  maxOriginalBytes?: number;   // originals larger than this get no open button (enkel: 20 MB, GRIND 4); undefined = no limit
  startScreen: 'dagens';
  textScale: number;           // 1 standard, 1.25 enkel
  navigation: 'bottom-tabs' | 'big-buttons';
  allowedLicences: string[] | 'all';
  defaultAreas: string[];      // area ids only, never streets or addresses
  look?: 'plain' | 'premium';  // visual style and richer layouts (UX review 2026-12-24); missing = plain (enkel)
  chatEndpoint?: string;       // base URL of server/chat (no secret); empty or missing = Fråga shows a calm explanation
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
  lat?: number;                // WGS84, typed by hand, approximate; both or neither. Only compared on the device
  lon?: number;                //   against catalogue pins, never sent, stored outside IndexedDB or logged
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
