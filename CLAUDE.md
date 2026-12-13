# CLAUDE.md – Tidslager

Spec version 1.1, 2026-11-15 (after GRIND 0). Read this file at the start of every session. Read only the docs the current build step names.

## What this is

Tidslager is a mobile-first web app (PWA) that adds historical layers to Stockholm: maps from 1625 to today, photos, texts, and personal places. One codebase, two builds selected by a **profile**:

- `standard` – Tidslager. Phone outdoors first, desktop second. All four modes.
- `enkel` – a Christmas gift for an 80+ user on Chromebook and Android. Three modes, larger everything, no location features. Must be ready and frozen by 2026-12-20.

Product spec: `docs/SPEC.md`. Data types: `docs/types.ts`. Build order: `docs/BYGGSEKVENS.md`.

## Owner

Lelle builds through natural language only and does not write code. He works on Windows with PowerShell. Explain commands as PowerShell, never bash. Ask before any decision marked GRIND in BYGGSEKVENS.md, and stop there until he answers.

## Stack (fixed unless a GRIND changes it)

- Vite + React 18 + TypeScript (strict). No server. Static build.
- PWA via `vite-plugin-pwa` (installable icon, offline shell).
- Styling: CSS custom properties from `src/theme/tokens.json`, no CSS framework. Font Jost (Google Fonts) with system fallback.
- Map images: plain `<img>` with pinch zoom first (`react-zoom-pan-pinch`), showing the ~3000 px zoom image (SPEC §5), never `huvudfil`. MapLibre GL only from step 9 (georeferenced layers).
- Data build: Node 20+ scripts in `scripts/`, no dependencies beyond what is needed. Tests: Vitest.
- Profile build: `--mode enkel` selects `profiles/enkel.json` through the `@profile` alias in vite.config.ts. No `.env.*` files are used; `.env*` is gitignored and the app has no secrets.
- No AI or paid API calls at runtime. If an AI feature is ever added, it must have prompt caching on static prefixes, model choice per subtask, retry cap with backoff, a kill switch and usage logging.

## Hard rules

1. **Facts only from sources.** Every text shown in the app comes from a post's own fields (`beskrivning`, `titel`, temasidor) or from curated text Lelle has approved in `content/`. Never invent dates, names or events. Every item shows creator (`upphov`), institution and a link to the Stockholmskällan post.
2. **Licence travels with the item.** Every catalogue item carries `licens`. The profile decides which licences are shown. Default for both profiles in v1: all, since use is private. A future commercial profile must filter NC and NC-ND.
3. **Private data never in the repo.** Genealogy, personal places, memories and anything about the gift recipient live in `private/` (gitignored) and are imported on the device into IndexedDB. Never commit them, never put them in `public/`, never log them.
4. **Simplicity in `enkel`.** One task per screen, body text ≥ 20 px, touch targets ≥ 56 px, text on every button, a large Back button on every screen, no popups, no hidden gestures, no login. See SPEC.md §4.
5. **Profile is the only switch.** No `if (profile === 'enkel')` scattered in components. Components read capabilities from the profile object (`modes`, `homeButtons`, `textScale`, `features`).
6. **Swedish UI, English code.** UI strings in `src/i18n/sv.json`. Code, comments and identifiers in English.
7. **No long dash (—) in UI text.** Use – or rephrase. Applies to the app's own strings and curated texts; source texts from Stockholmskällan are shown unchanged.

## Repo layout

```
tidslager/
  CLAUDE.md
  docs/            SPEC.md, BYGGSEKVENS.md, types.ts, BESLUT.md (log of GRIND answers)
  scripts/         build-data.mjs and helpers; mallar/ (empty templates); slakt-filter.mjs (npm run slakt)
  data/raw/        poster.jsonl (gitignored, 66 MB)
  data/zoom/       rendered map zoom images (gitignored, 300–500 MB, uploaded to hosting separately)
  public/data/     generated catalogue JSON (committed)
  content/         curated texts: dagens/, kartmakare/ (committed); *-utkast/ drafts, dev only
  profiles/        standard.json, enkel.json (no personal data)
  private/         gitignored: slakt.json, mina-platser.json, bilagor/
  src/             personal/ = code for the on-device import (never name a source folder "private":
                   .gitignore's private/ matches it at any depth)
```

## Working style

- One build step per session. At the end of a step: run tests, update `docs/BESLUT.md` if a decision was made, commit with a clear message, and write a traceability line: what was built, where, date.
- Read files selectively. Do not re-read the raw 66 MB file; use the generated catalogue.
- Use subagents only for broad sweeps (e.g. curating 30 stories) or an independent review at a GRIND.
- **At every GRIND, run the `fable-grindvakt` subagent before asking Lelle** (see "Fable vid grindarna" in BYGGSEKVENS.md). Log its verdict in `docs/FABLE-GRANSKNING.md`. Apply only the improvements Lelle approves.
- If something is blocked (network, package, font), try one way, then report the limitation and alternatives.
