# Beslut

Svar vid varje GRIND, nyast överst.

## 2026-11-29 – GRIND 3 (steg 2, Fable: GODKÄND MED ÄNDRINGAR)
- Lelle: "gör enligt bedömning". Alla punkter under Måste och Bör genomförs, plus 8, 9 och 16.
- 1: Tillbaka går direkt till startsidan från grenar som har en startknapp (`backPath` i `src/nav/routes.ts`, läser `profile.homeButtons`).
- 2: felmeddelanden har knappen "Försök igen". 3: ett lyckat zoomhämtning döljer bildfelet. 4: Dagens tidsresa skickar `zoom`. 5: `altText()` byter ut tom eller generisk alt-text mot titeln.
- 6: `scripts/deploy.ps1` och README beskriver deployen (vanlig commit, aldrig force).
- 7: `maxEntries` för `bilder` sänkt till 50. Steg 6 ska visa `navigator.storage.persisted()`.
- Fables fråga: `enkel` öppnar externa länkar i samma flik (ny profilflagga `features.externalLinksInNewTab`, standard true, enkel false). Lelle lämnade valet till bedömning, valet är Fables rekommendation.
- Kvar att göra på riktiga enheter: bekräfta i DevTools att cachen `zoom` får status 200 och `bilder` status 0, och att bilder laddas från de riktiga domänerna (punkt 4).

## 2026-11-29 – Steg 2 (tekniska val, ingen GRIND)
- Bildtest på localhost: Stockholmskällans bilder (302 → sklivedata.blob.core.windows.net) saknar CORS-huvud på första hoppet. Med `crossOrigin="anonymous"` blockerades bilden, utan det laddas den (bekräftat av Lelle i webbläsare). Därför laddas miniatyrer utan `crossOrigin` och zoombilderna (github.io, CORS `*`) med.
- Avvikelse från BYGGSEKVENS steg 2: `0` tas inte bort ur `cacheableResponse` för cachen `bilder`, eftersom miniatyrerna måste cachas som opaka svar. Cachen är begränsad till 100 poster (opaka poster räknas som stora i Chromes kvot). Zoombilderna har egen cache `zoom` med bara status 200.
- Jost är självhostad via `@fontsource-variable/jost` i stället för Google Fonts (fungerar offline, ingen extern begäran).
- Deploy: två publika repon, ett per bygge (Lelles val 2026-11-28).
- Dagens tidsresa: tre provberättelser i `content/dagens/`, alla `approved: false`, syns bara i dev tills Lelle godkänner.
- Profilerna fick fältet `description` (manifest och meta description).

## 2026-11-28 – Steg 1b (tekniska val, ingen GRIND)
- Verktyg: Poppler (`pdftoppm`) renderar första sidan av PDF-kartorna till JPG (kvalitet 80, längsta sida 3000 px). `ffmpeg` skalar ned JPG/PNG över 3000 px. JPG som redan är högst 3000 px kopieras orörda, utan omkodning. Inga nya npm-beroenden.
- Resultat: 475 av 476 kartor har zoombild, 440 MB i `data/zoom/` (största filen 4,4 MB). Post 27670 (död huvudfil) hoppas över. Inget misslyckades. 20 bilder är under 1 000 px långsida eftersom originalen är små. Kartan visas då i originalstorlek, utan uppskalning.
- Katalogen sätter `zoom: "<id>.jpg"` på de 475. Basadressen läggs i `src/` i steg 2, när uppladdningsadressen är känd.
- Uppladdat 2026-11-28 efter Lelles godkännande (publik repo): `lellehubo-ux/tidslager-zoom`, 475 JPG, Pages på `https://lellehubo-ux.github.io/tidslager-zoom/<id>.jpg`. Verifierat: HTTP 200 och `Access-Control-Allow-Origin: *`. Basadressen läggs i `src/` i steg 2, och `IMAGE_HOST_PATTERN` i `src/pwa/cacheRules.ts` måste få `lellehubo-ux.github.io` som värd.
- Spårbarhet: steg 1b byggt i `scripts/rendera-kartor.mjs` (kör `npm run render:maps`), 2026-11-28.

## 2026-11-28 – GRIND 2 (steg 1, Fable: GODKÄND MED ÄNDRINGAR)
- Områden: alla områdesnamn tar bestämd form, genitiv och sammansättningar ("Riddarholmen", "Östermalms", "Södermalmstorg"). Kartor: Söder 80, Östermalm 70, Gamla stan 58, City 50. Ersätter punkten om strikta helord längre ned.
- Foton i områdes- och gatufiler får ingen beskrivning i v1. Titel, upphov, institution och länk till posten räcker.
- Hosting: **GitHub Pages med två repon**. Appen i `tidslager`, zoombilderna i en egen repo (`tidslager-zoom`) med Pages, som skickar CORS-huvud så att service workern kan cacha dem. `enkel` får `lellehubo-ux.github.io/...`, inte `*.pages.dev`. Detaljer kvar till steg 1b och 7: `enkel` som egen repo eller under `/enkel/` med `base`, och att Pages på privat repo kräver betalplan. Sajten blir publik även om repot är privat. Privata data ligger aldrig i repot.
- Kartmakarnas rättning väntar till steg 3. Rapporten markerar listan som preliminär och steg 3-testet ska täcka strängarna i Fables punkt 6.
- Lelle lät byggsessionen avgöra Fables övriga punkter. Genomförda: Måste 1 (områden), 2 (flerordiga gatunamn), 3 (`types.ts`: `MapDetail`, `ListItem`, `AreaIndex`, `PagedList`, `fullDead`), Bör 4 (död huvudfil: `fullKind: 'unknown'` och `fullDead`), 5 (Okänt), 7 (testfil läser råfilen i `beforeAll`, verifierat utan råfil), 8 (`zoom` som filnamn, basadress i `src/`) och 9 (filantalet exkl. rapport.txt). Ej gjorda: 6 (steg 3), 10–14 (kan vänta; 11 aliasOf, 12 långa intervall och 13 tom `alt` tas upp i steg 2 och 5).
- Avvikelse mot BYGGSEKVENS: flerordiga gatunamn behåller prefixet (Birger Jarlsgatan, Stora och Lilla Nygatan, S:t blir Sankt). Därför är kontrollen "Bältgatan = 26744 och 33237" ändrad till Bältgatan 26744 och **Lilla Bältgatan 33237**, eftersom källan skriver "Lilla Bältgatan" i post 33237. Vill Lelle ha tillbaka den gamla kontrollen kan `Lilla` tas bort från prefixlistan i `scripts/lib/streets.mjs`.

## 2026-11-27 – Steg 1 (tekniska val, ingen GRIND ännu)
- Gatumatchning tillåter genitiv-s ("Valhallavägens allé"). Utan det blir kontrollsiffrorna 324 och 159 i stället för 326 och 160. Storabältgatan förblir egen gata, Bältgatan ger exakt posterna 26744 och 33237.
- (Ersatt vid GRIND 2, se ovan.) Områdesmönstren var först strikta helord med enstaka stammar.
- Råfilens `huvudfil` är delvis redan procentkodad. `safeUrl` avkodar före kodning så att inget dubbelkodas. Dubbelkodning gav fem falska 404 i första probe-körningen.
- Listfiler (`omraden/*`, `gator/*`) delas i sidor under 400 KB (`<namn>-2.json`, `pages` i första filen). Hårda gränsen 500 KB testas.
- Gator indexeras med minst 5 poster över alla typer. Gatufilerna innehåller bara poster med bild i typerna Karta, Foto, Bildkonst, Ritning.
- Kartmakare: personer och institutioner slås ihop på normaliserat namn ("Bentzer, Alfred" = "Alfred Bentzer (1856-1915)"). Upphov "Okänd" ingår inte. Institutioner med olika stavning ("Stockholms stadsbyggnadskontor" och "Stockholms stads byggnadskontor") slås inte ihop automatiskt, det hör till kureringen i steg 4.
- `public/data` blev 1 207 filer efter GRIND 2, ca 22 MB. Största filen 400 KB.

## 2026-11-19 – GRIND 1 (steg 0, Fable: GODKÄND MED ÄNDRINGAR)
- Appnamn för `enkel`: **"Kartor"**. Det får plats under ikonen, så profilen behöver inget fält `shortName`.
- Offline: bara katalogens indexfiler förcachas. Övriga katalogfiler cachas vid första användning (StaleWhileRevalidate). SPEC §6 är uppdaterad.
- `enkel` är alltid ljus (`darkTheme: false`), och `standard` följer systemet. SPEC §4 är uppdaterad.
- Fables punkter som är genomförda: 1 (bildcachen använder regex i `src/pwa/cacheRules.ts`), 2 (`darkTheme` styr temat), 3 (PNG-ikoner 192/512, platshållare), 4 (`crossOrigin` inskrivet i steg 2), 5 (CLAUDE.md rättad) och 6 (test för `appName`). Kan vänta-punkterna står i BYGGSEKVENS steg 2.

## 2026-11-15 – Steg 0 (tekniska val, ingen GRIND)
- Profilen väljs utan `.env`-filer. `vite.config.ts` läser `--mode` och pekar aliaset `@profile` på `profiles/<id>.json`. Okänt läge ger `standard`. Skäl: `.gitignore` har `.env*` och appen har inga hemligheter.
- Byggen hamnar i `dist/standard` och `dist/enkel`, så att de inte skriver över varandra.
- Vite 8 i stället för 7: `@vitejs/plugin-react` 6 kräver Vite 8. React stannar på 18.3 enligt stacken.
- `npm audit` visar måttliga varningar i `workbox-build` (beroende till `vite-plugin-pwa`). De gäller bara byggverktyget, inget skickas till webbläsaren. Ingen `--force`, som skulle nedgradera PWA-pluginen.

## 2026-11-15 – GRIND 0 (spec-granskning av Fable)
- Alla Fables punkter införs (Måste 1–7, Bör 8–12, Kan vänta). Spec v1.1.
- Kartbilder: alternativ B. Alla 476 kartor får zoombild ca 3000 px, renderad lokalt (steg 1b), lagras utanför git och laddas upp till hostingen. `huvudfil` öppnas bara som original.
- Kontrollgatorna (Valhallavägen, Artillerigatan, Eriksbergsgatan, Kattgränd, Bältgatan) står kvar i BYGGSEKVENS som testfall. Exakta adresser och fler platser kommer senare och läggs enbart i `private/mina-platser.json`. `MyPlaces` fick fält för adress, kvarter och andra platser.
- Släkten: manuell lista om GEDCOM saknas 2026-12-04. Mängd och bilagor okända; formatet tål få till hundratals personer och bilagor (`Person.attachments`, `private/bilagor/`). Omfånget för jul bestäms 2026-12-04.
- Kartmakarna: personer får egna sidor, myndigheter och kontor samlas på sidan "Kartverk och kontor" (`MapMaker.kind`).

## 2026-11-15 – Före GRIND 0
- Repo: `lellehubo-ux/tidslager` (privat), inte `lellehubo/tidslager` som i spec v1.0.
- Fable granskar vid varje grind och föreslår förbättringar. Byggsessionen genomför dem efter Lelles ja. Ny GRIND 0: granskning av spec-paketet.
