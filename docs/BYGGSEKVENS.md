# Byggsekvens – Tidslager

Version 1.1, 2026-11-15 (v1.0 + GRIND 0). En session per steg. Varje steg slutar med tester, commit och en spårbarhetsrad. GRIND = Claude stannar och frågar Lelle, och svaret loggas i `docs/BESLUT.md`.

Modellval: Sonnet för byggstegen. Opus för steg 0 och steg 9 (georeferering). Fable granskar vid varje grind (se nedan).

**Minsta julversion (`enkel`, frys 2026-12-20):** Dagens tidsresa, Kartboken med zoombilder, Kartmakarna, Platsens tidslinje, Mina gator. Släkten ingår om underlag finns 2026-12-04, som GEDCOM eller manuell lista. Annars döljs grenen i `profiles/enkel.json` och byggs efter jul.

## Fable vid grindarna

Vid varje GRIND, innan frågan ställs till Lelle, körs subagenten `fable-grindvakt` (`.claude/agents/fable-grindvakt.md`, model fable). Den granskar stegen sedan förra grinden mot CLAUDE.md, SPEC.md och types.ts och ger ett utlåtande: GODKÄND, GODKÄND MED ÄNDRINGAR eller UNDERKÄND.

1. Kör grindvakten med grindens nummer och eventuellt fokus.
2. Spara utlåtandet ordagrant i `docs/FABLE-GRANSKNING.md`, nyast överst.
3. Visa Lelle en kort sammanfattning ihop med grindfrågan. Ställ Fables frågor till Lelle en i taget.
4. Lelle väljer vilka förbättringar som genomförs. Byggsessionen genomför dem, kör testerna igen och loggar valet i BESLUT.md. Fable ändrar aldrig filer själv. Avböjer Lelle en punkt under "Måste åtgärdas" loggas det i BESLUT.md som en medveten avvikelse.
5. Vid UNDERKÄND går bygget inte vidare förrän punkterna under "Måste åtgärdas" är klara.

## GRIND 0 – Granskning av spec-paketet (före steg 0) – KLAR 2026-11-15
Fable granskade CLAUDE.md, SPEC.md, types.ts och BYGGSEKVENS.md mot varandra och mot datan. Ändringarna är införda i v1.1.

## Steg 0 – Repo och skelett (v47)
Läs: CLAUDE.md, SPEC.md §2, §5, §6.
- Skapa Vite + React + TS-projekt, `vite-plugin-pwa`, Vitest, mappstruktur enligt CLAUDE.md, `.gitignore` med `data/raw/`, `data/zoom/`, `data/kartor-filer.json`, `private/`, `node_modules/`, `dist/`, `.env*`.
- Profilerna `profiles/standard.json` och `profiles/enkel.json` enligt types.ts (med `features` och `homeButtons`). Välj profil vid bygget: `npm run build -- --mode enkel`.
- `npm run dev` ska visa en tom startskärm i båda profilerna.
**GRIND 1:** visa mappstrukturen och fråga om appnamnet för `enkel`. Förslag: "Stockholms kartor".

## Steg 1 – Datalagret (v47)
Läs: SPEC.md §5, types.ts.
- `scripts/build-data.mjs` läser `data/raw/poster.jsonl` och skriver katalogerna till `public/data/` enligt SPEC §5 (ingen fil över 500 KB, testat).
- Årtolkning av `tid` (reserv `skapad`) med tester för minst: "1733", "1802 till 1803", "14 oktober 1903", "1 januari 1995", "1900 till 1950", "-", "600 till 800", "-3700 till -2500" och tom sträng. Label är alltid `tid` ordagrant.
- Områdesmönster för v1, med Unicode-helord (SPEC §5), mot `titel`, `sokord`, `plats_kvarter`, `plats_ovriga` och `beskrivning`. En post kan tillhöra flera områden.
  - gamla-stan: `gamla stan|staden mellan broarna|stadsholmen|riddarholm`
  - sodermalm: `södermalm|katarina (församling|kyrka|kyrkogård|berget|hissen|bangata)|katarinavägen|katarinahissen|maria församling|maria magdalena|slussen|mariaberget`
  - ostermalm: `östermalm|ladugårdsland|ladugårdsgärde|hedvig eleonora`
  - city: `norrmalm|klara (församling|kyrka|sjö|strand|vattugränd|norra kyrkogata|södra kyrkogata)|klarabergs|klarakvarteren|stockholm city|cityomr|citykärn|cityomvandl|citysaner|jakobs (kyrka|torg|gata|kyrkogård)|jakobsgatan|s:t jakob|adolf fredrik|brunkeberg|hötorg`
- Gatuindex med helordsmatchning. Test: Bältgatan ger posten 26744 och Lilla Bältgatan posten 33237 (GRIND 2: flerordiga namn behåller sitt prefix); posterna 7552 och 7574 (Storabältgatan) får inte ingå i någon av dem; ett test visar att `/\bÖstermalm\b/` misslyckas på "på Östermalm", så att ingen återinför `\b`.
- `scripts/probe-files.mjs`: HEAD mot de 476 kartornas `huvudfil` (strypt, max 2 per sekund), skriver `data/kartor-filer.json` (bytes, content-type, status). Byggskriptet läser den och sätter `fullKind` och `fullBytes`. Döda länkar (minst en känd: `1729nr_ordning.jpg`) listas i rapporten.
- Skriv `public/data/rapport.txt` med antal per typ, område och gata, årtal som inte gick att tolka och döda huvudfiler.
- Kontrollsiffror. Gator (2026-11-15, Unicode-helord med genitiv-s): Valhallavägen 326 poster, Artillerigatan 160, Eriksbergsgatan 34, Kattgränd 9, Bältgatan 1 och Lilla Bältgatan 1 (Storabältgatan 2, får inte räknas). Kartor: 476. Kartor per område (GRIND 2, områdesnamn tar bestämd form, genitiv och sammansättningar): Söder 80, Östermalm 70, Gamla stan 58, City 50. Gator med minst 5 poster: 554.
**GRIND 2:** visa rapporten. Fråga om hosting: privat repo + Cloudflare Pages (gratis) eller GitHub Pro + Pages, och var zoombilderna (300–500 MB, utanför git) ska ligga.

## Steg 1b – Zoombilder till kartorna (v47–48)
Läs: SPEC.md §5 Zoombilder.
- `scripts/rendera-kartor.mjs` körs på Lelles dator. Hämtar de 476 huvudfilerna strypt (1 per sekund, som `hamta.mjs`), renderar PDF till JPG med ca 3000 px långsida och skalar ned större JPG/PNG. Resultat i `data/zoom/<id>.jpg` (gitignored). Hoppa över kartor med `fullDead` (post 27670, ingen fil att rendera). Verktyg: prova först Poppler (`pdftoppm`); fungerar det inte, pdf.js i Node. Rapportera valet.
- Skriptet kan avbrytas och återupptas (hoppar över färdiga filer) och skriver en sammanställning: antal, total storlek och misslyckade.
- Uppladdning till hostingen enligt GRIND 2. Byggskriptet sätter `zoom` för kartor som har en zoombild, som filnamn `<id>.jpg`. Basadressen till hostingen läggs på ett ställe i `src/`, aldrig i katalogen (GRIND 2).
- Licens: formatbyte och nedskalning av CC-BY-NC-ND-kartor till privat bruk är inte bearbetning. Licensen visas oförändrad.

## Steg 2 – Appskal och designsystem (v47–48)
Läs: SPEC.md §4, §6.
- Tokens för ljust och mörkt tema, typografi med Jost, textskala från profil.
- Navigering: `bottom-tabs` (standard) och `big-buttons` (enkel, knappar från `profile.homeButtons`), Tillbaka-knapp, rubrikrad.
- Bildkomponent: `bild` först, sedan zoombilden, vänligt fel. **Bekräfta i webbläsare att bilder från stockholmskallan.stockholm.se (302 → sklivedata.blob.core.windows.net) laddas från localhost och från den riktiga domänen.** Rapportera resultatet. Bilder laddas med `crossOrigin="anonymous"` så att service workern cachar riktiga svar, inte opaka. Bekräfta i DevTools att cachen `bilder` får status 200, inte 0, och ta sedan bort `0` ur `cacheableResponse` i vite.config.ts.
- Småpunkter från Fable GRIND 1: ikonen dubbelt i precache (`includeAssets` + glob), manifestet saknar `id` och `description` (och `base`/`scope` om hostingen hamnar på en undersökväg), `<meta name="theme-color">` och `description` i index.html, lyssnare för temabyte under körning, körtidsvalidering `assertProfile` av profilen.
- Startskärm med Dagens tidsresa från tre provberättelser i `content/dagens/`.
- **Första deploy av skalet** enligt GRIND 2 och installationstest som PWA på Chromebook, så att hosting, ikon och Chromebook är provade i v48.
**GRIND 3:** Lelle provar på telefonen via lokalt nätverk (`npm run dev -- --host`) och på Chromebook via deployen. Fable-grindvakten gör en oberoende tillgänglighetsgranskning av `enkel` mot SPEC §4 (fokus för grinden).

## Steg 3 – Arkivet (v48)
Läs: SPEC.md §3 Kartboken, Kartmakarna.
- Kartboken: lista, filter på område, kartvy med zoombild, pinch zoom, alla källfält och "Öppna originalet".
- Kartmakarna: normalisering av `upphov`. Dela på `/\)\s*,\s*/`, slug på efternamn + förnamn, så att "Bentzer, Alfred" och "Alfred Bentzer (1856-1915)" blir en. Påhlman har tre varianter och Bentzer två, och båda ska bli en vardera (test). Uteslut "Okänd". Märk myndigheter och kontor `kind: 'institution'`. Sidor för personer med minst 3 kartor och en sida "Kartverk och kontor" för myndigheterna.
- Utkast till texter i `content/kartmakare/` (typen `MakerText`) bara från fakta i posterna och temasidorna, markerade `approved: false`.
**GRIND 4:** Lelle provar Kartboken och Kartmakarna på Chromebook (deployen). Fable granskar steg 1b–3.

## Steg 4 – Dagens tidsresa, kurering (v48–49)
- En subagent tar fram 30 berättelser ur posterna, med tyngdpunkt på hans fyra områden. Bara fakta från postens egna fält, med källänk. Alla `approved: false`.
- Lelle godkänner i en enkel lista (`npm run kurera` öppnar en lokal sida med godkänn/avvisa).

## Steg 5 – Då och nu: Platsens tidslinje (v49)
- Tidslinje per område med kartor och foton blandade, gruppering per årtionde, äldst först, ett årtionde laddat i taget.
**Fable-kontroll (ingen fråga till Lelle):** grindvakten granskar steg 4–5. Utlåtandet loggas. Vid UNDERKÄND stannar bygget och Lelle tillfrågas.

## Steg 6 – Mitt Stockholm och Släkten (v50)
Läs: SPEC.md §3 Mina gator, Släkten, §6; types.ts privata typer.
- **2026-12-04:** Lelle meddelar vilket underlag som finns (GEDCOM, manuell lista, bilagor). Omfånget för jul bestäms och loggas i BESLUT.md.
- Dold importsida `/#/import` som tar emot JSON och bilagor och sparar i IndexedDB, med `navigator.storage.persist()`. Visar bara antal. Sidan visar också resultatet av `navigator.storage.persisted()`, och Chromebook-provet ska bekräfta `true` (GRIND 3: opaka bildsvar i cachen räknas stort i Chromes kvot, och utan persist kan Chrome rensa IndexedDB med de privata uppgifterna).
- Mina gator: platser från `mina-platser.json` (gator nu, exakta adresser och fler platser senare), album per gata och kartor från tiden.
- Släkten: personkort, bilagor och platser kopplade till församlingskartor, foton och gator. Ska fungera från några få till hundratals personer (sökning när fler än 20).
- `scripts/gedcom-till-json.mjs` körs lokalt på Lelles dator: GEDCOM in, `private/slakt.json` ut, levande personer bortfiltrerade (född efter 1930 utan dödsdatum, och alla utan födelseår). Skriptet skriver aldrig personuppgifter till konsolen, bara antal. Om GEDCOM saknas: en mall `private/slakt-mall.json` (`source: 'manual'`) som Lelle fyller i, och samma filter körs på den.
**GRIND 5:** Fable-granskning av integriteten (fokus för grinden): inget privat i git, i `public/`, i `dist/`, i service worker-cachen eller i loggar.

## Steg 7 – Driftsättning och frys av julklappen (v51)
- Deploy enligt GRIND 2. PWA-ikon, namn och startskärm för `enkel`.
- Test på Android och Chromebook: installera som ikon, öppna utan nät (skalet ska fungera), bildladdning, import.
- Import på mottagarens Chromebook (GRIND 5): flytta `private/` med **USB-minne**, aldrig via Google Drive eller e-post (SPEC §6). Installera appen som ikon **före** importen, så att importsidan visar "Lagringen är beständig". Prova filväljaren med flera filer, "Öppna dokumentet" och Tillbaka i appfönstret, ett stort foto, appen utan nät med data kvar, och i DevTools att IndexedDB `tidslager-privat` finns och att Cache Storage saknar privata poster.
- A3-tryckfil för en karta över en av hans platser, ur zoombilden eller huvudfilen.
**GRIND 6:** Lelle godkänner julversionen.
- Frys efter godkännandet: tagga `enkel-v1.0` och gör bara buggrättningar därefter.

## Steg 8 – Här, version 1 (bara standard, v51 eller januari)
- Geolocation → omvänd geokodning (Nominatim, cache, strypning, policykrav i SPEC §3) → bilder från gatan. Fallback: välj gata.

## Steg 9 – Georeferering (januari 2027)
- Börjar med nätverkstestet (HAR) av Jämför kartor, inklusive om koordinater för `pa_karta`-poster går att hämta. Väg A: befintliga lager. Väg B: egen georeferering av 1855, 1909 och 1733 med kontrollpunkter i QGIS eller GDAL, egna tiles.
**GRIND 7:** välj väg A eller B.
- Därefter: Kartan under fötterna, Tona mellan åren, Försvunnet Stockholm, Promenader, Kartdetektiven, kartprickar i Mitt Stockholm.

## Spårbarhetsrad (slutet av varje session)
`Byggt: <vad> · Var: <repo>/<gren>/<commit> · Version: <datum> · Nästa: steg <n>`
