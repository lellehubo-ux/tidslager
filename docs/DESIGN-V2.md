# Tidslager standard: native premium UX, spec v2 (final)

Applies only to the `standard` profile (`look: "premium"`). `enkel` must render pixel-identical to enkel-v1.0, with byte-identical `index.html` and manifest.

Gate every structural change with `premium` from `src/profile/look.ts`, or with `profile.navigation === 'bottom-tabs'`, or with `profile.features.*`. Never check `profile.id` (hard rule 5). Every CSS rule is scoped to `[data-look='premium']`. Do not edit `profiles/enkel.json`, `profiles/standard.json` or `tokens.looks.plain`.

Read first: `CLAUDE.md`, and `docs/UX-OVERSYN.md` ("Visuell riktning" and "Regler som en omdesign måste behålla", which stay valid).

A parallel stream is finishing features in `src/screens/<mode>/`. Change those files only where this spec says so, usually one line, and re-read each shared file just before editing it.

---

## 0. Scoring of the three proposals

Each criterion is scored from 1 to 5.

| Criterion | P1 "Native first" | P2 "Fyra kapitel" | P3 "Kartan först" |
|---|---|---|---|
| Fixes the duplicated menu | 5: one nav, desktop top bar, no mode cards | 5 | 5 |
| Hero / premium start page | 5: full bleed, under the status bar, skeleton frame | 4: good, but the hero title is h1 and the paper body is weaker | 4: hero plus time axis; hero year is distinctive |
| Clear section relationships | 4: overline with mode icon, parent-named Back, three visual levels, intro "Fem vägar in" | 5: question, standfirst, kind/needs tags, numbered index | 4: one concept (time axis), but it is abstract and expensive |
| Native feel | 5: tab memory, re-tap to top, large-title collapse, sheet, view transitions, chrome colour | 3: magazine metaphor; roman numerals read editorial, not native | 4 |
| Elegance | 4 | 4 | 4 |
| Buildability in one session | 4 | 3: chapter heroes, kinds, four rails | 2: TimeRibbon (5 variants), new route, `eras`, profile flag in enkel.json |
| Hard rules / enkel safety | 4: scope test, placeholders | 4 | 3: edits enkel.json and reorders the profile |
| Desktop | 4 | 4 | 4 |
| Item coverage (20/22/23/25) | 5 | 5 | 5 |
| Clarity of spec | 4 | 4 | 4 |
| **Total** | **44** | **37** | **33** |

**Base: P1.**

Grafts:
- From P2:
  - "needs" tags on branch rows ("Använder plats", "På enheten").
  - Unbuilt branches as non-link rows.
  - Accurate location wording (Bilder härifrån calls Nominatim, so never write that "the position never leaves the phone").
  - "Se kartan i Kartboken" CTA under the story.
  - Colophon.
  - Featured branch per mode defined in code, not in the profile.
- From P3: the Dela button (Web Share), and the rule that thumbnails in lists follow the existing MapRow credit convention.

Rejected:
- P3 TimeRibbon, the era route and the `features.intro` flag (would touch enkel.json).
- P2 chapter heroes, numerals and token `vars` via `applyTheme`.
- P1 desktop `DetailBar` (simplified, see 2.4).

---

## 1. Information architecture

### 1.1 One global navigation: `TabBar`

There is exactly one `<nav class="tab-bar" aria-label={t('nav.main')}>` in the DOM. It is a fixed bottom bar on phones and tablets (< 64rem) and a sticky top bar on desktop (≥ 64rem). The desktop side rail is deleted, and so are the mode cards on Home.

The tabs, in order:

| Tab | href | Icon | Label key | Swedish |
|---|---|---|---|---|
| Start | `#/` | `IconStrata` (new: three offset stacked arcs, same motif as the app icon) | `tab.start` | Start |
| Här | `#/har` | `ModeIcon har` (exists) | `mode.har` | Här |
| Då och nu | `#/da-och-nu` | existing | `mode.da-och-nu` | Då och nu |
| Arkivet | `#/arkivet` | existing | `mode.arkivet` | Arkivet |
| Mitt Stockholm | `#/mitt-stockholm` | existing | `mode.mitt-stockholm`, short form `tab.short.mitt-stockholm` | Mitt Stockholm / Mitt |

- The mode tabs come from `Object.keys(profile.modes)`. Start is always first.
- **Narrow label rule:** every link renders `<span class="tab-label">{full}</span>`. Only when a `tab.short.<id>` key exists, it also renders `<span class="tab-label-short" aria-hidden="true">{short}</span>`. Below `26.5rem` (424 px) the full label becomes visually hidden (screen readers still read it) and the short label shows. From 26.5rem up, only the full label shows.
- `aria-current="page"` is set on the tab whose mode equals `route[0]`, or on Start when the route is `/` or `/import`.
- The bar is hidden while `html.map-fullscreen-open` or `html.intro-open` is set.

New pure module `src/nav/tabMemory.ts` (with `tabMemory.test.ts`):

```ts
// Remembers the last route per tab in sessionStorage 'tidslager.tabs' ({ [tab]: '/har/promenader' }); every access in try/catch.
export function rememberRoute(segments: string[]): void;             // called by App on every route change (premium only)
export function tabHref(tab: string /* '' = Start */, current: string[]): string; // '#/har/promenader' or '#/har'
export function isTabRoot(tab: string, segments: string[]): boolean;
```

- Start never remembers a route: its href is always `#/`.
- **Re-tap on the active tab:** if `isTabRoot`, call `window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' })`. Otherwise call `preventDefault` and set `location.hash = '#/' + tab`.

### 1.2 Three levels, three visual patterns

1. **Mode (tab root)** `/har`: large title with the mode icon in gold, a lead (`modeLead.*`), then "Börja här" (a featured branch card) and "Mer i Här" (a grouped list). No Back button.
2. **Branch root** `/har/promenader`: an overline with the mode icon and mode name (a link to the mode), a large title (the branch name), a lead (`branchLead.*`), and the needs tag. Back reads "‹ Här".
3. **Detail** (any `rest.length ≥ 1`): an inline title in the AppBar and the content (map) directly below. Back reads "‹ {branch name}" at depth 1 and "‹ Tillbaka" deeper.

The mode icon recurs in four places: the tab, the mode header, the branch overline, and the Home shelf tag. That repetition is the visual thread that shows how sections relate.

New pure module `src/nav/backLabel.ts` (with a test):

```ts
// Label of the parent screen for Back. segments = current route.
// parent length 1 -> modeLabel; parent length 2 -> branchLabel; '/' -> t('tab.start'); deeper -> t('nav.back').
export function backLabel(segments: string[]): string;
```

- The Back target stays `backPath(profile, route)`. It is unchanged, and `historyStack.goBack` is still used.
- `BackButton` gets an optional `label` prop:
  - Premium renders `<IconChevronLeft/>` and the label.
  - Plain renders exactly the old markup (`←` plus "Tillbaka").
  - In premium, `aria-label` = `t('nav.backTo', { name })` → "Tillbaka till Här".
- Premium: mode roots get `back = undefined`. Import keeps Back to `/`, with the label "Start".

New `src/nav/featured.ts` (with a test):

```ts
export const FEATURED: Record<ModeId, BranchId> = { har: 'kartan-under-fotterna', 'da-och-nu': 'tona', arkivet: 'kartboken', 'mitt-stockholm': 'sparat' };
export const UNBUILT: BranchId[] = ['minnen'];   // the feature stream removes an id when the branch ships
export const BRANCH_NEEDS: Partial<Record<BranchId, 'location' | 'device'>> = {
  'bilder-harifran': 'location', 'kartan-under-fotterna': 'location', 'pa-vag-forbi': 'location',
  'mina-gator': 'device', slakten: 'device', sparat: 'device',
};
export function featuredOf(mode: ModeId, branches: BranchId[]): BranchId; // FEATURED[mode] if in branches, else branches[0]
```

The test checks two things: every `FEATURED` value belongs to its own mode in `standard.json`, and every needs key is a branch in the profile.

---

## 2. Shell and chrome

### 2.1 `App.tsx`

- Extract the route switch into `src/nav/useScreen.ts`. It returns `{ kind, title, screen, back, mode, branch, depth }`, where `depth = rest.length` for branches.
- The plain path in `App.tsx` renders exactly today's JSX.
- When `premium`, render `<PremiumShell …/>` (`src/nav/PremiumShell.tsx`):

```tsx
<div className="shell">
  <TabBar current={route} />              {/* first in DOM; fixed bottom on phone, sticky top on desktop */}
  <AppBar variant={variant} title={title} back={back && { to: back, label: backLabel(route) }} />
  <main id="main">
    {showPageHeader && <PageHeader … />}  {/* mode root and branch root only */}
    {screen}
  </main>
  {showIntro && <FirstRun onDone={…} />}
</div>
```

- `variant`:
  - `'home'` for kind home.
  - `'large'` for a mode root, or a branch with depth 0.
  - `'inline'` for everything else (depth ≥ 1, import, georef).
- Call `rememberRoute(route)` in an effect on `routeKey`.
- Change the existing scroll reset from `useEffect` to **`useLayoutEffect`** in both paths. This moves the timing before paint, so a page transition never shows a scroll jump. Enkel looks the same.

### 2.2 `AppBar` (`src/nav/AppBar.tsx`, premium only)

`<header class="app-bar" data-variant data-scrolled>`, sticky at top 0, `padding-top: var(--safe-top)`, height `calc(var(--bar-height) + var(--safe-top))`.

| Variant | Left | Centre | Background |
|---|---|---|---|
| `home` | `Wordmark` in `--color-hero-ink` | – | transparent over the hero; glass after the hero is scrolled past (`data-scrolled="true"`, which also switches the wordmark to ink) |
| `large` | Back (if any) | `<p class="app-bar-title" aria-hidden="true">`, opacity 0 → 1 (160 ms) once the PageHeader sentinel has passed | transparent until scrolled, then glass plus a hairline |
| `inline` | Back | `<h1 class="app-bar-title">` (1.0625rem/600, ellipsis) | glass plus a hairline when scrolled |

- Glass: `background: var(--glass-bar); backdrop-filter: saturate(1.6) blur(20px)`. Fallback `@supports not (backdrop-filter: blur(1px))`: `var(--color-paper)` at 96 %.
- `src/nav/useScrolledPast.ts` uses an IntersectionObserver on a sentinel ref, with `rootMargin: calc(-1 * bar height)` expressed in px (`-(52 + safe-top)`; read `--safe-top` via `getComputedStyle`). It returns a boolean. No scroll listeners.
- The AppBar of the `home` variant also calls `setChromeColor(mapTable)` while the hero is visible and `setChromeColor(paper)` after (see 6.3).

### 2.3 `PageHeader` (`src/components/PageHeader.tsx`)

Props: `{ kind: 'mode' | 'branch'; mode: ModeId; branch?: BranchId; sentinelRef }`.

```html
<header class="page-header">
  <!-- mode: --> <span class="page-mode-icon"><ModeIcon/></span>          <!-- gold, 28 px -->
  <!-- branch: --> <a class="page-overline" href="#/har"><ModeIcon/> Här</a>  <!-- accent, 0.8125rem/600, 44 px hit area -->
  <h1 class="large-title">Promenader</h1>
  <p class="page-lead">Gå en sträcka med en gammal karta i handen</p>
  <!-- branch with needs: --> <span class="tag"><IconLocate/> Använder plats</span>
  <div ref={sentinelRef} class="page-sentinel" />
</header>
```

- Large title: `var(--type-large-title)`, Jost 500, `letter-spacing: -0.015em`, line-height 1.1, `margin: 4px 0 6px`.
- Lead: 1.0625rem, `inkMuted`, max 40ch.
- The screens' own intro paragraphs stay unchanged and read as the next paragraph. The premium CSS `.page-header + * > p:first-child` gives them `color: var(--color-ink-muted)`.

### 2.4 Desktop (≥ 64rem)

- `.tab-bar` is restyled as a 64 px sticky top bar in glass:
  - `Wordmark` on the left (a `<span>`, not a link, because Start is the home link).
  - The tabs to the right as text plus a 20 px icon, gap 4 px, each with padding 0 14 px.
  - Active tab: accent colour plus `box-shadow: inset 0 -2px 0 var(--color-accent)`.
  - The short label is never shown.
- `.app-bar` becomes an **in-flow breadcrumb row**: `position: static`, no glass, no hairline, height auto, `padding: 24px 0 0`. It is shown only when there is a Back. For variant `inline`, the `h1` is 1.5rem/500 next to the Back link. For variant `home`, and for `large` without Back (mode roots), it is `display: none`.
- Content: `max-width: 76rem`, centred, gutter 40 px.
- Result: exactly one navigation element on every width.

### 2.5 Phone geometry

- `--safe-*` = `env(safe-area-inset-*, 0px)`.
- TabBar:
  - `position: fixed; inset-inline: 0; bottom: 0`, height `calc(var(--tab-height) + var(--safe-bottom))`, `padding-bottom: var(--safe-bottom)`.
  - Glass plus a top hairline. Five equal columns.
  - Icon 24 px, label `var(--type-tab)` 600 with `white-space: nowrap`.
  - Active indicator: a 56×30 px pill in `accentSoft` behind the icon, radius 999. Icon and label turn `accent`, with icon `stroke-width: 2`. The pill animates `scale(.6) → 1` over 200 ms.
  - Inactive: `inkMuted`.
- `main`: `padding: 0 var(--gutter) calc(var(--tab-height) + var(--safe-bottom) + var(--space-6))`. On Home, padding-top is 0.

---

## 3. Start (Home)

`Home.tsx`: `if (premium) return <HomePremium/>;`. The BigButtons and plain paths stay exactly as they are. New folder `src/screens/home/`:

- `HomePremium.tsx` (≤ 80 lines)
- `HomeHero.tsx`
- `StoryPaper.tsx`
- `Shelf.tsx`
- `MapCarousel.tsx`
- `Colophon.tsx`
- `homeShelves.ts` (pure, with a test)

Move the premium part of `DagensCard.tsx` here, together with a shared hook `src/content/useDagens.ts` (story pick plus `useJson('dagens/<id>.json')`). `DagensCard.tsx` keeps only the plain path.

### 3.1 Hero (`HomeHero`)

- Height `min(86svh, 48rem)`. `margin-top: calc(-1 * (var(--bar-height) + var(--safe-top)))` and `margin-inline: calc(-1 * var(--gutter))`, so the image runs under the transparent AppBar and the status bar. Background `var(--color-map-table)`.
- Image: `CatalogImage` with the Dagens item (`thumb` → `zoom` cross-fade 320 ms; **never `huvudfil`**). `object-fit: cover; object-position: 50% 35%`.
- Ken Burns: `scale(1.06) → 1` over 12 s with `var(--ease)`, played once after load. Off under reduced motion.
- Scrims: `::before` = `var(--scrim-top)`, `::after` = `var(--scrim-bottom)`.
- Content, bottom-left, `padding: 0 var(--gutter) 40px`, colour `--color-hero-ink`:
  1. Overline `home.dagens.overline` ("Dagens tidsresa · 25 december"): `--type-overline`, 600, uppercase, letter-spacing .14em, colour `--color-hero-gold`.
  2. The item title as `<h1>` (Home has no other h1): `var(--type-display)`, Jost 300, line-height 1.05, `text-wrap: balance`, clamped to 3 lines.
  3. Year: 1.25rem, `--color-hero-gold`, tabular-nums.
  4. **Credit row** (hard rules 1 and 2, visible without expanding): `{upphov} · {institution} · {licens}` and a link "Stockholmskällan ↗" (`source.link`). 0.8125rem, hero-ink at 80 %, with a link underline.
  5. Button `home.hero.read` "Läs dagens tidsresa": a glass button on dark (`rgb(255 250 243 / .16)` plus blur 12 px, hero-ink text, 1px `rgb(255 250 243 / .28)` border), 48 px high, radius pill. It calls `document.getElementById('dagens-text').scrollIntoView({ behavior })`. It is not a hash link.
- States:
  - **Loading:** the hero frame renders right away: a skeleton gradient (`linear-gradient(110deg, #1d1915 30%, #2a241f 50%, #1d1915 70%)` with a shimmer over 1.4 s, off under reduced motion), the overline, and two skeleton title bars (60 % and 40 % wide, 28 px tall, radius 6). Keep a `role="status"` element with the visually hidden text `home.dagens.loading`. No visible "Hämtar".
  - **No story:** hero with `CARD_IMAGES.arkivet`, loaded through `ItemLookup`/`useJson` so its credit row shows. Title `home.hero.fallbackTitle` "Stockholm i lager", text `home.dagens.empty`.
  - **Error:** a glass panel in the hero with `home.dagens.error` and the primary button `action.retry`.

### 3.2 Story (`StoryPaper`)

- `<article class="story-paper">` with `margin-top: -28px; border-radius: 24px 24px 0 0; background: var(--color-paper); position: relative; padding: 28px var(--gutter) 8px; margin-inline: calc(-1 * var(--gutter))`.
- Decorative grabber `::before`: 36×4 px, `--color-line`, radius 2, centred at top 10 px.
- Children:
  - `<div id="dagens-text">` holding `story.text`: 1.125rem, line-height 1.6, max 60ch. The first paragraph's `::first-letter` is Jost 300, 3.2em, `--color-gold`, `float: left`, line-height .9, margin-right 6 px. Typography only; the text is unchanged.
  - `draft-note` in dev, as today.
  - `SourceStrip` (5.2).
  - Action row:
    - "Se kartan i Kartboken" (primary, `home.dagens.openMap`), only when the item id is in `kartor.json`. Use the existing catalogue lookup; if no sync lookup exists, link when `item.type === 'Karta'`, to `#/arkivet/kartboken/<id>`.
    - "Stockholmskällan ↗" (secondary).
    - `SaveButton`.

### 3.3 Shelves: content that teaches the tabs

`Shelf` markup:

```html
<section class="shelf" aria-labelledby="shelf-x">
  <header class="shelf-head">
    <span class="shelf-mode"><ModeIcon/> Arkivet</span>   <!-- a label, NOT a link: the tab bar is the navigation -->
    <h2 id="shelf-x">Ur kartboken</h2>
    <a class="shelf-all" href="#/arkivet/kartboken">Visa alla ›</a>
  </header>
  …
</section>
```

- `.shelf-mode`: overline style in `inkMuted`, with the icon in gold at 16 px.
- h2: `--type-title`.
- Shelves are separated by `--space-7` (48 px).
- Each shelf renders only if its branch exists (`pathFor(profile, id)`).

1. **Här, "Där du står"** (only if `profile.features.geolocation`): a wide card. Image `CARD_IMAGES['kartan-under-fotterna']` at 16:9, radius 20, decorative `alt=""`. Below it:
   - title `home.here.title` "Se var du står på kartan från 1855"
   - primary button `home.here.action` "Visa var jag är" → `#/har/kartan-under-fotterna`
   - tertiary link `home.here.pictures` "Gamla bilder härifrån ›" → `#/har/bilder-harifran`
   - meta `home.here.privacy` "Platsen frågas först när du trycker."
   - **No geolocation call on Home.**
2. **Då och nu, "Tona mellan åren"**: one card (16:10, radius 20). Two map thumbnails split diagonally: the left one has `clip-path: polygon(0 0, 58% 0, 42% 100%, 0 100%)`, the right one fills the card behind it. Taken from the first pair in `georef/index.json`. The two years show in `--type-display` 300 white on a bottom scrim, at the left and right corners. Whole card → `#/da-och-nu/tona`. Lead `branchLead.tona`.
3. **Arkivet, "Ur kartboken"** (`MapCarousel`): 10 maps from `pickCenturySpread(items, 10)` in `homeShelves.ts`.
   - Deterministic selection: split the year span of maps that have a `thumb` into 10 equal buckets and take the oldest map in each non-empty bucket. Tested: ascending years, no duplicates, all have a thumb, at most n.
   - Row: `display: grid; grid-auto-flow: column; grid-auto-columns: 9.5rem; gap: 12px; overflow-x: auto; scroll-snap-type: x mandatory; scroll-padding-inline: var(--gutter); padding-inline: var(--gutter); margin-inline: calc(-1 * var(--gutter)); overscroll-behavior-x: contain; scrollbar-width: none`.
   - Card (`.carousel-card`, a link to `#/arkivet/kartboken/<id>`, `scroll-snap-align: start`):
     - image 4:5, radius 14
     - year 1.5rem/300 in `--color-gold`
     - title 2-line clamp, 0.9375rem/500
     - creator 1 line, meta
     - This matches the existing MapRow convention: a list shows the creator, and the detail shows all credits.
   - "Visa alla {count} ›" uses `home.archive.all` with the count from the data.
   - Desktop: 5 visible columns (`grid-auto-columns: calc((100% - 4*16px)/5)`), with ‹ › icon buttons in the shelf head under `(hover: hover)`.
4. **Arkivet, "Kartdetektiven"**: a compact horizontal card. Thumbnail 72×72 radius 12 (`CARD_IMAGES.kartdetektiven`, decorative), title `home.detective.title` "Gissa årtalet ur en kartdetalj", and a secondary pill button `home.detective.action` "Spela" → `#/arkivet/kartdetektiven`.
5. **Mitt Stockholm**: one grouped-list row, "Dina gator, din släkt och det du sparat ›" (`home.mine.row`) → `#/mitt-stockholm`, with the house icon. **No private data, no counts, nothing from IndexedDB** (hard rule 3).
6. **Colophon**: a centred 48 px gold hairline, a small wordmark, `home.colophon` "Kartor, bilder och texter ur Stockholmskällan. Varje post visar upphov, institution och licens." in meta, centred, max 36ch.

### 3.4 Home on desktop

- Hero: inside the content width, `height: 72vh; border-radius: 28px; margin: 24px 0 0` (no negative margins). Title max 14ch at `calc(var(--type-display) * 1.2)`.
- Story paper: no negative margin or radius. It sits in a `grid-template-columns: 3fr 2fr; gap: 48px` row with the "Där du står" shelf in the right column.
- The Tona and Kartdetektiven shelves sit side by side, 1fr 1fr.

---

## 4. Mode screen (`ModeOverview`)

`ModeScreen.tsx`: `if (premium) return <ModeOverview mode={mode}/>`. The plain list stays unchanged. `src/screens/mode/ModeOverview.tsx` (≤ 120 lines) plus `src/components/BranchRow.tsx`.

PageHeader (from App) is followed by:

1. Overline `mode.start` "Börja här".
2. **Featured card** for `featuredOf(mode, branches)`:
   - whole card is a link
   - image 16:10 `CARD_IMAGES[id]` (decorative), radius 20, `--shadow-1`
   - title 1.375rem/500, lead `branchLead.*`, needs tag
   - a trailing primary pill label `mode.open` "Öppna" (a span inside the link)
   - press: `scale(.98)`
3. Overline `mode.more` "Mer i {mode}".
4. **Grouped list** (`.inset-list`, `<ul>`) for the remaining branches in profile order:
   - one `surfaceRaised` block, radius 16, hairline dividers indented 76 px
   - `BranchRow`: thumbnail 52×52 radius 10, title 1.0625rem/500, lead in meta (1 line, ellipsis), the needs tag as a 12 px icon plus text after the lead, and `IconChevron` in `inkMuted`
   - min-height 68 px
   - pressed: `background: color-mix(in srgb, var(--color-ink) 6%, transparent)`
   - **Unbuilt** (`UNBUILT`): a non-link `<li aria-disabled="true">` at 60 % opacity, with the pill `branch.comingSoon` "Kommer senare" and no chevron.

Desktop: `grid-template-columns: 3fr 2fr; gap: 32px`. The featured card is on the left and the list on the right.

`FeatureCards.tsx` is no longer used. Delete it and its CSS after `grep -r FeatureCards src` is empty. Enkel uses `.mode-cards`, not FeatureCards.

---

## 5. Branch, detail and map views

### 5.1 Branch roots

PageHeader (2.3) plus the screen as it is. Premium CSS only:
- `.map-list` and the `.mode-cards` lists inside branches (AreaPicker, DecadeList) get the inset-list look.
- `.map-row` becomes a list row with a 64 px thumbnail, radius 10.

The markup is shared with enkel and is not changed.

### 5.2 Detail pattern: "Kartbordet och arket"

Applies to `KartDetail`, timeline `ItemScreen`, `FotterMap`, `TonaView`, `WalkView` and the Försvunnet detail.

- AppBar `inline`.
- `.map-detail-map`:
  - edge to edge (`margin-inline: calc(-1 * var(--gutter))`)
  - `height: min(64svh, 125vw)`
  - `background: var(--color-map-table)`
  - the map is centred and never cropped (`object-fit: contain`)
- The existing ZoomShell glass controls stay: a vertical stack at the bottom right, 44 px circles (+, −, reset, full screen). The full-screen view respects all four safe-area insets and keeps `MapCaption` as the bottom credit row. **Maps are never filtered or inverted**, in any scheme.
- `.map-detail-text` becomes the **sheet**: `margin-top: -20px; position: relative; border-radius: 22px 22px 0 0; background: var(--color-paper); padding: 24px var(--gutter) 0; margin-inline: calc(-1 * var(--gutter))`, with the decorative grabber. It scrolls with the page; there is no gesture. Content order:
  1. `h2` title (1.5rem/500).
  2. Year `.detail-year`: 2rem/300 in `--color-gold`, tabular.
  3. Description (source text, unchanged).
  4. `SourceStrip`.
  5. Action row:
     - `SaveButton` (primary)
     - "Stockholmskällan ↗" (secondary)
     - **"Dela"** (`share.action`, tertiary): rendered only when `navigator.share` exists. It calls `navigator.share({ title, text: year, url: sourceUrl })` inside try/catch and ignores `AbortError`.
     - "Om källan" (`facts.about`, tertiary): opens `Sheet`.
- OSM attribution stays visible, unchanged, in Bilder härifrån and Kartan under fötterna (0.75rem, on a glass chip at the bottom left of the map stage).
- Stockholmskällan markers keep the text "Stockholmskällans markering, ungefär här".
- Desktop: the existing two columns stay (map sticky on the left at `calc(100dvh - 64px - 48px)`, sheet on the right at 26rem with no negative margin and no radius).

`SourceStrip` (`src/components/SourceStrip.tsx`, always visible):

```html
<dl class="source-strip">
  <div><dt class="visually-hidden">Upphov</dt><dd class="src-creator">…</dd></div>
  <div><dt class="visually-hidden">Institution</dt><dd>…</dd></div>
  <div><dt class="visually-hidden">Licens</dt><dd><span class="licence-pill">CC BY</span></dd></div>
</dl>
```

- Line 1: creator (ink, 500).
- Line 2: institution · licence pill (meta). The pill is 0.75rem with a 1 px `line` border, radius pill, padding 1 px 8 px.
- The "Stockholmskällan ↗" link sits in the action row directly below, so it is visible without expanding anything.

`ItemFacts` premium path (`FactsBox`): `SourceStrip`, the action row, and `<Sheet title={t('facts.about')}>`. The sheet holds the full `dl`: Upphov, Institution, Licens, Objekt-ID, Post, `tid` verbatim, Källhänvisning, Rättigheter, and the Original link. The plain path is untouched.

### 5.3 `Sheet` (`src/components/Sheet.tsx`)

- Props: `{ open: boolean; onClose(): void; title: string; children }`.
- Built on `<dialog>`: `showModal()` when open, `close()` otherwise. That gives a focus trap, Esc and an inert background. Listen to `cancel` and `close` and call `onClose`. A backdrop click (`event.target === dialog`) closes it.
- Phone: `margin: auto 0 0; width: 100%; max-width: 100%; max-height: 88svh; border-radius: 22px 22px 0 0; padding: 0 var(--gutter) calc(var(--space-5) + var(--safe-bottom)); background: var(--color-surface-raised); border: 0`. `::backdrop`: `rgb(20 17 14 / .45)`.
- Head: decorative grabber, title 1.125rem/600, and the text button "Klar" (`sheet.close`) on the right, 44 px. No drag.
- Motion: `transform: translateY(100%) → 0` over 320 ms with `var(--ease-sheet)`, via `@starting-style` and `transition-behavior: allow-discrete`. Without support it opens instantly.
- Desktop: `margin: 0 0 0 auto; height: 100dvh; max-height: 100dvh; width: 28rem; border-radius: 22px 0 0 22px`. It slides in from the right (`translateX(100%) → 0`).

### 5.4 Chips and segments (CSS only)

`.filter-chips[role=group] > button[aria-pressed]`:
- With 2 to 4 options (`:not(:has(> :nth-child(5)))`), they render as a segmented control:
  - track `color-mix(in srgb, var(--color-ink) 7%, transparent)`, radius 12, padding 3
  - selected segment: `surfaceRaised` with `--shadow-1` and radius 9
  - 36 px visual height inside a 44 px hit area
- With more options, they render as scrollable pill chips: `aria-pressed=true` gets an `accentSoft` background and `accent` text.

---

## 6. Motion, touch and native details

### 6.1 Page transitions

`src/nav/navDirection.ts` (pure, with a test): `navDirection(prev: string[], next: string[]): 'push' | 'pop' | 'tab' | 'none'`.
- Different first segment, or either side `[]`: `tab`.
- Same first segment and a longer path: `push`. Shorter: `pop`. Equal: `none`.

`src/nav/useRoute.ts`, premium only: the subscribe wrapper does the following on `hashchange`:

```ts
const dir = navDirection(prevSegments, parsePath(location.hash));
if (premium && document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches && dir !== 'none') {
  document.documentElement.dataset.nav = dir;
  document.startViewTransition(() => flushSync(onChange));
} else onChange();
```

The plain path stays identical.

CSS (`motion.css`; every selector starts with `html[data-look='premium']`):
- `push`: new from `translateX(28%)` plus opacity 0; old to `translateX(-12%)` plus opacity .6. 320 ms, `var(--ease)`.
- `pop`: mirrored.
- `tab`: cross-fade 180 ms.
- `.tab-bar { view-transition-name: tab-bar }` and `.app-bar { view-transition-name: app-bar }`, with `::view-transition-group(tab-bar), ::view-transition-group(app-bar) { animation: none }`.
- Fallback: the existing small rise animation on `main > *`.

### 6.2 Press feedback

- On all links and buttons: `-webkit-tap-highlight-color: transparent; touch-action: manipulation`.
- `.tab-bar`, `.app-bar` and buttons get `user-select: none; -webkit-touch-callout: none`. Content text does not.
- Cards, `.carousel-card` and buttons: `transition: transform var(--duration-press) ease-out`, with `:active { transform: scale(.97) }`.
- Rows (`.inset-list a`): background tint instead of scale.
- Tabs: only the icon scales, to `.88`.
- Hover styles only inside `@media (hover: hover)`.

`src/nav/haptic.ts`: `haptic(kind: 'light' | 'success' | 'error')` calls `navigator.vibrate?.(8 | [10,40,10] | 30)`, only when `matchMedia('(display-mode: standalone)')` matches and reduced motion is off. It is used for Kartdetektiven answers and Save. Never on every tap.

### 6.3 Standalone and PWA (item 23, completing e4db19d)

`vite.config.ts` `transformIndexHtml` adds two placeholders to `index.html`:
- `%VIEWPORT%`:
  - premium: `width=device-width, initial-scale=1, viewport-fit=cover`
  - plain: exactly `width=device-width, initial-scale=1.0`
- `%APPLE_META%`, on its own line:
  - premium: `<meta name="apple-mobile-web-app-capable" content="yes" />` + `<meta name="mobile-web-app-capable" content="yes" />` + `<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />` + `<meta name="apple-mobile-web-app-title" content="Tidslager" />`
  - plain: an empty string, and the line itself is removed so the output is byte-identical (replace `'    %APPLE_META%\n'` as a whole).

Manifest, `look === 'premium'` only:
- `display_override: ['standalone']`
- `categories: ['travel', 'education']`
- `shortcuts`, each with the 192 icon:
  - "Var är jag?" → `./#/har/kartan-under-fotterna`
  - "Kartboken" → `./#/arkivet/kartboken`
  - "Tona mellan åren" → `./#/da-och-nu/tona`

  Constants in vite.config, with a comment that they mirror `sv.json`.

`theme_color` and `background_color` stay paper. The icons stay as in e4db19d (three stacked sheets). Verify the 180, 192 and 512 sizes exist and that the maskable safe zone holds; do not regenerate them.

`applyTheme.ts`: export `setChromeColor(color: string)`, which writes `meta[name=theme-color]`. The AppBar `home` variant uses it as described in 2.2 and restores paper on unmount.

`@media (display-mode: standalone)` (premium): `html { overscroll-behavior-y: none }`.

### 6.4 Reduced motion

`motion.css` comes last. Under reduced motion:
- no view transitions (JS skips them)
- no Ken Burns, shimmer or pin pulse
- sheets and pages appear instantly
- presses change background only, with no scale
- `scroll-behavior: auto`
- no haptics

The existing global kill switch stays.

---

## 7. Tokens (item 25) and dark mode

### 7.1 `tokens.json`

Add to `looks.premium` only; plain is untouched:

| Key | light | dark | Use |
|---|---|---|---|
| `mapTable` | `#14110e` | `#0e0c0a` | map stage, hero background, full screen, chrome colour over the hero |
| `heroInk` | `#fffaf3` | `#f4ecdf` | text on the hero, intro images and full screen |
| `heroGold` | `#d9b66a` | `#d1ad62` | overline and year on the hero |

`applyTheme` already writes every key as `--color-<kebab>`, so no code change is needed.

`contrast.test.ts` additions, for premium light and dark:
- `heroInk` vs `mapTable` ≥ 7
- `heroGold` vs `mapTable` ≥ 4.5
- `inkMuted` vs `surfaceRaised` ≥ 4.5

`look.test.ts` addition: `Object.keys(tokens.looks.plain)` equals `['light','dark','fontSizeBase','radius']`, and the plain light and dark key sets are unchanged.

### 7.2 `src/theme/premium/tokens.css` (non-colour tokens; replaces lines 5–24 of premium.css)

```css
[data-look='premium'] {
  --space-1:4px; --space-2:8px; --space-3:12px; --space-4:16px; --space-5:24px; --space-6:32px; --space-7:48px; --space-8:64px;
  --safe-top:env(safe-area-inset-top,0px); --safe-bottom:env(safe-area-inset-bottom,0px);
  --safe-left:env(safe-area-inset-left,0px); --safe-right:env(safe-area-inset-right,0px);
  --gutter:max(20px, var(--safe-left), var(--safe-right));
  --bar-height:52px; --tab-height:58px; --topbar-height:64px;
  --radius-small:8px; --radius-card:20px; --radius-sheet:22px; --radius-pill:999px;   /* --radius (14px) comes from tokens.json */
  --type-display:clamp(2.25rem, 9vw, 3.5rem); --type-large-title:clamp(2rem, 8.5vw, 2.5rem);
  --type-title:1.5rem; --type-heading:1.125rem; --type-body:1rem; --type-meta:.875rem; --type-overline:.75rem; --type-tab:.6875rem;
  --duration-press:90ms; --duration-fast:160ms; --duration-base:240ms; --duration-page:320ms;
  --ease:cubic-bezier(.2,.8,.2,1); --ease-sheet:cubic-bezier(.32,.72,0,1);
  --glass-bar:color-mix(in srgb, var(--color-paper) 78%, transparent);
  --glass:color-mix(in srgb, var(--color-surface) 72%, transparent);
  --scrim-top:linear-gradient(to bottom, rgb(20 17 14 / .55), transparent 28%);
  --scrim-bottom:linear-gradient(to top, rgb(20 17 14 / .9), rgb(20 17 14 / .4) 42%, transparent 70%);
  --shadow-1:0 1px 2px rgb(31 26 22 / .06), 0 8px 24px rgb(31 26 22 / .06);
  --shadow-2:0 2px 4px rgb(31 26 22 / .08), 0 16px 40px rgb(31 26 22 / .12);
}
@media (min-width: 64rem) { [data-look='premium'] { --gutter:40px; } }
```

- `--map-dark` is replaced by `var(--color-map-table)` everywhere.
- Type roles (in `base.css`):

  | Role | Weight / line-height / letter-spacing | Extra |
  |---|---|---|
  | display | 300 / 1.05 / -0.015em | |
  | large title | 500 / 1.1 / -0.015em | |
  | title | 500 / 1.2 | |
  | heading | 500 / 1.3 | |
  | body | 400 / 1.55 | max 62ch |
  | meta | 400 / 1.45 | `inkMuted` |
  | overline | 600 / – / .14em | uppercase |

  All numerals use `font-variant-numeric: tabular-nums lining-nums`.
- Gold is only for details: hero overline and year, mode icon in the header, year in lists and details, drop cap, colophon rule.

### 7.3 Dark mode ("kartbord i lampljus"), `theme-dark.css`

Rules apply under `@media (prefers-color-scheme: dark)` and premium:
- Bars use glass on paper at 72 % plus a `line` hairline.
- The active tab pill is `accentSoft` (#3a2a22) with the icon in `accent`.
- Sheets, `Sheet`, cards and the inset list use `surfaceRaised` plus a 1 px `line` border. No shadows (`--shadow-1: 0 0 0 1px var(--color-line)`, as today).
- Catalogue thumbnails outside full screen and the hero get `filter: brightness(.92)`, applied to thumbnails only. The map stage, full screen and hero keep `filter: none`.
- Scrims and the hero look the same in both schemes.
- `applyTheme` keeps writing paper to theme-color.

---

## 8. Empty states (item 20)

`src/components/EmptyState.tsx` (≤ 60 lines).

Props: `{ imageId?: number; title: string; text: string; action?: { href: string; label: string } | { onClick(): void; label: string } }`.

- The image is a public catalogue map (`CARD_IMAGES[branch]`) loaded via the existing item lookup, shown as a 120 px circle with `filter: sepia(.35) saturate(.7); opacity: .85`. **Under it, a credit line** `empty.credit` "Karta: {upphov}" in 0.75rem meta.
- Then the title (1.25rem/500), the text (meta, max 34ch, centred) and the button (secondary, or primary when it is the only way forward).
- Premium only. Screens use `premium ? <EmptyState …/> : <p>{t('x.empty')}</p>`. That is one changed line per screen, coordinated with the feature stream.
- `LoadState` errors in premium use EmptyState without an image, with `IconCloudOff` (48 px, `inkMuted`), `empty.error.title`, `empty.error.text` and the primary button `action.retry`. This replaces the red border, in premium only.

| Screen | Title key → string | Text (existing key, unchanged) | Action |
|---|---|---|---|
| Promenader | `empty.walk.title` "Promenaderna ritas fortfarande" | `walk.empty` | "Gå till Kartboken" (`empty.toArchive`) → `#/arkivet/kartboken` |
| Försvunnet | `empty.forsvunnet.title` "Inga platser ännu" | `forsvunnet.empty` | "Tona mellan åren" (`home.tona.title`) → `#/da-och-nu/tona` |
| Sparat | `empty.saved.title` "Inget sparat ännu" | `saved.empty` | `empty.toArchive` |
| Mina gator | `empty.minagator.title` "Dina gator väntar" | `minagator.empty` | none |
| Släkten | `empty.slakten.title` "Släkten är inte inlagd" | `slakten.empty` | none |
| Minnen (BranchPlaceholder, deep link) | `empty.minnen.title` "Minnen kommer senare" | `branch.soon` (existing) | "Till Mitt Stockholm" (`empty.toMine`) → `#/mitt-stockholm` |
| Kartboken, no hits | `empty.kartboken.title` "Inga kartor här" | `kartboken.empty` | `empty.showAll` "Visa alla" (onClick resets the filter) |
| Tona, no pairs | `empty.tona.title` "Inga par ännu" | `tona.empty` | `empty.toArchive` |

If any of the existing text keys does not exist, add it with the plain-language text from the corresponding screen; do not invent historical content. Mina gator and Släkten offer no import link (import stays hidden).

---

## 9. First-run intro (item 22)

Files:
- `src/screens/intro/FirstRun.tsx` (≤ 120 lines).
- `src/screens/intro/firstRun.ts` with a test: `hasSeenIntro()` and `markIntroSeen()` against localStorage `tidslager.introSeen.v1`, each in try/catch. If storage throws, return `true`: never nag, never loop.

Behaviour:
- Rendered by PremiumShell only when the **first** route of the session is `/` and `!hasSeenIntro()`. Deep links and shortcuts skip it.
- A full-screen `<dialog>` (via `showModal()`) with `html.intro-open` (hides the TabBar) and a `mapTable` background.
- A horizontal `scroll-snap-type: x mandatory` track with 3 slides. Buttons are always present: swiping is optional, never required.
- Slides 1 and 2:
  - A catalogue image edge to edge in the top 58 %, with a scrim.
  - A credit line on the image: `{upphov} · {institution} · Stockholmskällan ↗` (hero-ink, 0.75rem).
  - The title (`--type-large-title`) and text (1.0625rem) on paper below.
- Slides:
  1. Image `CARD_IMAGES.arkivet`. Title **"Stockholm i lager"**, text "Kartor, bilder och texter från 1625 till i dag, ur Stockholmskällans samlingar."
  2. If `features.geolocation`: image `CARD_IMAGES['kartan-under-fotterna']`, title **"Stå mitt i historien"**, text "Se var du står på en karta från 1855. Appen frågar efter platsen först när du ber om det." Otherwise: image `CARD_IMAGES.tona`, title "Samma plats, olika år", text `modeLead.da-och-nu`.
  3. No image. Title **"Fem vägar in"**, then a vertical list of the 5 tabs (icon, name, and `modeLead.*`; for Start, `intro.startLead` "Dagens tidsresa och det bästa ur samlingarna"), then text `intro.3.text` (phone) or `intro.3.textWide` (≥ 64rem).
- Controls:
  - "Hoppa över" (tertiary, top right at `safe-top + 12px`).
  - Dots (`aria-hidden`), plus visually hidden "Bild {n} av 3".
  - "Nästa", which becomes **"Börja utforska"** on the last slide (primary, full width, 52 px).
  - Left and right arrow keys move between slides. Esc equals "Hoppa över".
  - Focus moves to each slide's heading.
- Skip, Börja utforska and Esc all call `markIntroSeen()` and close.
- **No location prompt and no private data.**

---

## 10. CSS structure

`src/theme/premium.css` (932 lines) is split into `src/theme/premium/`. Each file is ≤ 200 lines, and every selector part starts with `[data-look='premium']` or `html[data-look='premium']`. `main.tsx` imports `./theme/premium/index.css`.

| File | Contents |
|---|---|
| `index.css` | only `@import`s, in the order below |
| `tokens.css` | 7.2 |
| `base.css` | body, type roles, links, `.meta`, `.overline`, focus ring (2 px `--color-focus`, offset 2), `.visually-hidden`, `.tag`, `.licence-pill` |
| `chrome.css` | AppBar variants, Back, Wordmark, PageHeader, `main` paddings, standalone |
| `tabbar.css` | phone tab bar, pill indicator, short label |
| `buttons.css` | primary, secondary, tertiary, glass-on-dark, icon button, chips, segments, danger |
| `cards.css` | featured card, inset list, BranchRow, carousel card, horizontal card |
| `home.css` | hero, skeleton, story paper, drop cap, shelves, Tona split, colophon |
| `lists.css` | Kartboken gallery, map-row, decade rows, link lists |
| `map.css` | map stage, glass controls, full screen, caption, pin, OSM chip, Tona panel, walk stops |
| `detail.css` | detail sheet, `.detail-year`, SourceStrip, action row |
| `facts.css` | full facts `dl` inside Sheet |
| `sheet.css` | 5.3 |
| `games.css` | Kartdetektiven |
| `empty.css` | EmptyState, LoadState error |
| `intro.css` | 9 |
| `theme-dark.css` | 7.3 |
| `desktop.css` | everything at `min-width: 64rem` |
| `motion.css` | keyframes (prefix `tlp-`), view transitions, press feedback, reduced motion (last) |

Delete the side-rail rules, the `.feature-cards.is-large` home grid and `#modes-heading`.

`src/theme/premiumScope.test.ts`:
- Load the files with `import.meta.glob('./premium/*.css', { query: '?raw', import: 'default', eager: true })`.
- Strip comments. For each rule outside `@keyframes`, split the selector on `,` and require every part to contain `[data-look='premium']`.
- `@media`, `@supports` and `@starting-style` blocks are recursed into.

---

## 11. Copy (`src/i18n/sv.json`; no long dash)

```json
"tab.start": "Start",
"tab.short.mitt-stockholm": "Mitt",
"nav.backTo": "Tillbaka till {name}",
"mode.start": "Börja här",
"mode.more": "Mer i {mode}",
"mode.open": "Öppna",
"needs.location": "Använder plats",
"needs.device": "Bara på den här enheten",
"branch.comingSoon": "Kommer senare",
"source.link": "Stockholmskällan",
"share.action": "Dela",
"facts.about": "Om källan",
"sheet.close": "Klar",
"home.hero.read": "Läs dagens tidsresa",
"home.hero.fallbackTitle": "Stockholm i lager",
"home.dagens.openMap": "Se kartan i Kartboken",
"home.here.shelf": "Där du står",
"home.here.title": "Se var du står på kartan från 1855",
"home.here.action": "Visa var jag är",
"home.here.pictures": "Gamla bilder härifrån",
"home.here.privacy": "Platsen frågas först när du trycker.",
"home.tona.title": "Tona mellan åren",
"home.archive.title": "Ur kartboken",
"home.archive.all": "Visa alla {count}",
"home.detective.title": "Gissa årtalet ur en kartdetalj",
"home.detective.action": "Spela",
"home.mine.row": "Dina gator, din släkt och det du sparat",
"home.shelf.all": "Visa alla",
"home.colophon": "Kartor, bilder och texter ur Stockholmskällan. Varje post visar upphov, institution och licens.",
"intro.skip": "Hoppa över",
"intro.next": "Nästa",
"intro.start": "Börja utforska",
"intro.progress": "Bild {n} av {total}",
"intro.startLead": "Dagens tidsresa och det bästa ur samlingarna",
"intro.1.title": "Stockholm i lager",
"intro.1.text": "Kartor, bilder och texter från 1625 till i dag, ur Stockholmskällans samlingar.",
"intro.2.title": "Stå mitt i historien",
"intro.2.text": "Se var du står på en karta från 1855. Appen frågar efter platsen först när du ber om det.",
"intro.2.altTitle": "Samma plats, olika år",
"intro.3.title": "Fem vägar in",
"intro.3.text": "Allt nås från menyn längst ned. Varje del hör till en av dem.",
"intro.3.textWide": "Allt nås från menyn upptill. Varje del hör till en av dem.",
"empty.credit": "Karta: {upphov}",
"empty.toArchive": "Bläddra i Kartboken",
"empty.toMine": "Till Mitt Stockholm",
"empty.showAll": "Visa alla",
"empty.walk.title": "Promenaderna ritas fortfarande",
"empty.forsvunnet.title": "Inga platser ännu",
"empty.saved.title": "Inget sparat ännu",
"empty.minagator.title": "Dina gator väntar",
"empty.slakten.title": "Släkten är inte inlagd",
"empty.minnen.title": "Minnen kommer senare",
"empty.kartboken.title": "Inga kartor här",
"empty.tona.title": "Inga par ännu",
"empty.error.title": "Det gick inte att hämta just nu",
"empty.error.text": "Kontrollera anslutningen och försök igen."
```

Keep all existing keys; plain still uses them. `home.modes.heading` stays (plain). `branchLead.minnen` is unchanged; the pill carries "Kommer senare".

---

## 12. File plan

**New**
- `src/nav/`:
  - `PremiumShell.tsx`, `useScreen.ts`, `AppBar.tsx`, `TabBar.tsx`, `useScrolledPast.ts`, `haptic.ts`
  - pure modules with tests: `tabMemory.ts`, `navDirection.ts`, `backLabel.ts`, `featured.ts`
- `src/components/`: `PageHeader.tsx`, `Wordmark.tsx`, `SourceStrip.tsx`, `Sheet.tsx`, `EmptyState.tsx`, `BranchRow.tsx`; icons `IconStrata`, `IconChevron`, `IconChevronLeft`, `IconCloudOff`, `IconShare` in `icons.tsx`
- `src/content/useDagens.ts`
- `src/screens/home/`: `HomePremium`, `HomeHero`, `StoryPaper`, `Shelf`, `MapCarousel`, `Colophon` (`.tsx`), plus `homeShelves.ts` with a test
- `src/screens/mode/ModeOverview.tsx`
- `src/screens/intro/FirstRun.tsx`, `firstRun.ts` with a test
- `src/theme/premium/*.css` (19 files), `src/theme/premiumScope.test.ts`

**Changed**
- `App.tsx`: premium delegate, `useLayoutEffect`
- `useRoute.ts`: premium transitions
- `BackButton.tsx`: `label` prop, premium icon
- `Home.tsx`, `ModeScreen.tsx`, `DagensCard.tsx` (plain only), `BranchPlaceholder.tsx`, `ItemFacts.tsx` (premium path), `LoadState.tsx`
- one-line EmptyState switches in Promenader, Forsvunnet, Sparat, MinaGator, Slakten, Kartboken, Tona
- `KartDetail`/`ItemScreen`: Dela button and wrapper class only, if missing
- `applyTheme.ts` (`setChromeColor`), `tokens.json`, `contrast.test.ts`, `look.test.ts`
- `index.html` (`%VIEWPORT%`, `%APPLE_META%`), `vite.config.ts`
- `sv.json`, `main.tsx`

**Removed**
- `src/theme/premium.css`
- `src/nav/BottomTabs.tsx`, after TabBar replaces it (check with grep)
- `src/components/FeatureCards.tsx`, if unused

---

## 13. Build order (one session; run `npm test` after each step)

1. Split `premium.css` into `premium/` as a pure move, plus `premiumScope.test`. Build both profiles and screenshot-compare enkel against enkel-v1.0. Commit `refactor(theme): split premium.css into src/theme/premium`.
2. Tokens (7.1, 7.2), contrast and look tests, `index.html`/vite placeholders and manifest extras. Diff enkel's `dist` `index.html` and `manifest.webmanifest`: they must be identical.
3. Pure modules: `tabMemory`, `navDirection`, `backLabel`, `featured`, with tests.
4. `useScreen`, `PremiumShell`, `TabBar` (phone and desktop), `AppBar`, `PageHeader`, `useScrolledPast`, `BackButton` label. Rail removed.
5. Home: hero, story paper, shelves, carousel, colophon. Mode cards removed.
6. `ModeOverview` and `BranchRow`.
7. `SourceStrip`, `Sheet`, premium `ItemFacts`, detail sheet CSS, Dela.
8. View transitions, press feedback, haptics, standalone, chrome colour, reduced motion.
9. `EmptyState` in its 8 places and the LoadState error.
10. `FirstRun`.
11. Dark-mode pass.
12. Verify in Chrome DevTools on localhost:
    - 390×844 with safe areas emulated, 360×780 and 1440×900
    - light and dark, reduced motion, `display-mode: standalone`
    - console clean, no `huvudfil` request
13. Commit `feat(standard): native premium shell, hero home and single navigation`. Update `docs/BESLUT.md` ("Start", "Mitt" and the featured branches). Run `fable-grindvakt` before showing Lelle, and add a traceability line.

If time runs short, cut in this order: haptics, then view transitions (keep the rise animation), then shortcuts, then the Sheet (show the full `dl` inline with `<details>` for citation and rights). Never cut the single nav, the hero, PageHeader and Back labels, credit visibility or the enkel identity checks.

---

## 14. Acceptance checklist

- [ ] Exactly one `nav[aria-label="Huvudmeny"]` in the DOM. A bottom bar on < 64rem and a top bar on ≥ 64rem. No rail, and no mode cards on Home.
- [ ] Phone, first view of Home: the hero image covers ≥ 80 % of the viewport and runs under the status bar in standalone. No visible "Hämtar".
- [ ] The hero, story, detail sheet, full screen, intro images and empty-state images show creator, institution, licence and the Stockholmskällan link without expanding. List and carousel thumbnails show the creator (MapRow convention).
- [ ] Every branch root shows the mode icon and name above its title. Back on a branch root says the mode's name. Mode roots have no Back. Depth 1 says the branch name.
- [ ] Re-tapping the active tab scrolls to top or returns to the tab root. Each tab remembers its last route within the session.
- [ ] The large title collapses into the AppBar title on scroll. There is exactly one h1 per screen.
- [ ] No `<img>` with a `huvudfil` URL. OSM attribution is visible in Bilder härifrån and Kartan under fötterna.
- [ ] No private data on Home, in the intro, in card images or in empty states. No geolocation call before the user taps.
- [ ] Reduced motion: no transitions, no Ken Burns, no shimmer, no pulse, no scale on press.
- [ ] The intro shows once, only when the first route is `/`, and is skipped on deep links. Blocked storage never causes a loop.
- [ ] `npm test` is green, including the new tests (tabMemory, navDirection, backLabel, featured, homeShelves, firstRun, premiumScope, contrast, look).
- [ ] `npm run build` and `npm run build -- --mode enkel` both succeed. Enkel `index.html` and manifest are byte-identical, and enkel screens are pixel-identical to enkel-v1.0.
- [ ] `grep -rn "profile.id\|=== 'enkel'" src` finds nothing new. No "—" in `sv.json`. Every file in `src/` is ≤ ~200 lines.

## 15. Defaults to confirm with Lelle (built as stated unless he says otherwise)

1. Start tab name: **"Start"** (alternative: "I dag").
2. Short tab label under 424 px: **"Mitt"** (alternative: the full "Mitt Stockholm" at 10 px, which risks clipping).
3. Credit level on carousel and list thumbnails: **creator only** (existing MapRow convention). Alternative: creator · institution on a second line.
