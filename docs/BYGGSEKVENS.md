# Byggsekvens – Tidslager

Version 1.0, 2026-11-15. En session per steg. Varje steg slutar med tester, commit och en spårbarhetsrad. GRIND = Claude stannar och frågar Lelle, och svaret loggas i `docs/BESLUT.md`.

Modellval: Sonnet för byggstegen. Opus för steg 0 och steg 9 (georeferering). Fable granskar vid varje grind (se nedan).

## Fable vid grindarna

Vid varje GRIND, innan frågan ställs till Lelle, körs subagenten `fable-grindvakt` (`.claude/agents/fable-grindvakt.md`, model fable). Den granskar stegen sedan förra grinden mot CLAUDE.md, SPEC.md och types.ts och ger ett utlåtande: GODKÄND, GODKÄND MED ÄNDRINGAR eller UNDERKÄND.

1. Kör grindvakten med grindens nummer och eventuellt fokus.
2. Spara utlåtandet ordagrant i `docs/FABLE-GRANSKNING.md`, nyast överst.
3. Visa Lelle en kort sammanfattning ihop med grindfrågan.
4. Lelle väljer vilka förbättringar som genomförs. Byggsessionen genomför dem, kör testerna igen och loggar valet i BESLUT.md. Fable ändrar aldrig filer själv.
5. Vid UNDERKÄND går bygget inte vidare förrän punkterna under "Måste åtgärdas" är klara.

## GRIND 0 – Granskning av spec-paketet (före steg 0)
Fable granskar CLAUDE.md, SPEC.md, types.ts och BYGGSEKVENS.md mot varandra och mot datan (stickprov i `data/raw/poster.jsonl`). Lelle godkänner ändringarna i specen innan steg 0 börjar.

## Steg 0 – Repo och skelett (v47)
Läs: CLAUDE.md, SPEC.md §2, §5, §6.
- Skapa Vite + React + TS-projekt, `vite-plugin-pwa`, Vitest, mappstruktur enligt CLAUDE.md, `.gitignore` med `data/raw/`, `private/`, `node_modules/`, `dist/`.
- Profilerna `profiles/standard.json` och `profiles/enkel.json` enligt types.ts. Välj profil vid bygget: `npm run build -- --mode enkel`.
- `npm run dev` ska visa en tom startskärm i båda profilerna.
**GRIND 1:** visa mappstrukturen och fråga om appnamnet för `enkel`. Förslag: "Stockholms kartor".

## Steg 1 – Datalagret (v47)
Läs: SPEC.md §5, types.ts.
- `scripts/build-data.mjs` läser `data/raw/poster.jsonl` och skriver katalogerna till `public/data/`.
- Årtolkning av `tid` med tester för minst: "1733", "1802 till 1803", "14 oktober 1903", "1 januari 1995", "1900 till 1950", "-".
- Områdesmönster för v1, mot titel, sökord, plats och beskrivning:
  - gamla-stan: `gamla stan|staden mellan broarna|stadsholmen|riddarholm`
  - sodermalm: `södermalm|katarina|maria församling|maria magdalena|slussen|mariaberget`
  - ostermalm: `östermalm|ladugårdsland|ladugårdsgärde|hedvig eleonora`
  - city: `norrmalm|klara|city|jakob|adolf fredrik|brunkeberg|hötorg`
- Gatuindex med helordsmatchning och test för fällan Bältgatan/Storabältgatan.
- Skriv `public/data/rapport.txt` med antal per typ, område och gata, samt årtal som inte gick att tolka.
- Kontrollsiffror (räknade 2026-11-14, ska stämma ungefär): 476 kartor; kartor per område Söder 47, Östermalm 35, Gamla stan 30, City 26; Valhallavägen 326 poster, Artillerigatan 160, Eriksbergsgatan 34, Kattgränd 9, Bältgatan 2.
**GRIND 2:** visa rapporten. Fråga om hosting: privat repo + Cloudflare Pages (gratis) eller GitHub Pro + Pages.

## Steg 2 – Appskal och designsystem (v47–48)
Läs: SPEC.md §4.
- Tokens för ljust och mörkt tema, typografi med Jost, textskala från profil.
- Navigering: `bottom-tabs` (standard) och `big-buttons` (enkel), Tillbaka-knapp, rubrikrad.
- Bildkomponent: förhandsbild först, sedan huvudfil, vänligt fel. **Testa direkt om bilder från stockholmskallan.stockholm.se laddas från localhost och från den riktiga domänen.** Rapportera resultatet.
- Startskärm med Dagens tidsresa från tre provberättelser i `content/dagens/`.
**GRIND 3:** Lelle provar på telefonen via lokalt nätverk (`npm run dev -- --host`). Fable-grindvakten gör en oberoende tillgänglighetsgranskning av `enkel` mot SPEC §4 (fokus för grinden).

## Steg 3 – Arkivet (v48)
Läs: SPEC.md §3 Kartboken, Kartmakarna.
- Kartboken: lista, filter på område, kartvy med pinch zoom och alla källfält.
- Kartmakarna: gruppering och normalisering av `upphov`, sidor för makare med minst 3 kartor.
- Utkast till texter i `content/kartmakare/` bara från fakta i posterna och temasidorna, markerade `approved: false`.

## Steg 4 – Dagens tidsresa, kurering (v48–49)
- En subagent tar fram 30 berättelser ur posterna, med tyngdpunkt på hans fyra områden. Bara fakta från postens egna fält, med källänk. Alla `approved: false`.
- Lelle godkänner i en enkel lista (`npm run kurera` öppnar en lokal sida med godkänn/avvisa).

## Steg 5 – Då och nu: Platsens tidslinje (v49)
- Tidslinje per område med kartor och foton blandade, gruppering per årtionde, äldst först.
**GRIND 4:** Lelle provar Kartboken och tidslinjen på Chromebook eller liknande.

## Steg 6 – Mitt Stockholm och Släkten (v50)
Läs: SPEC.md §3 Mina gator, Släkten; types.ts privata typer.
- Dold importsida `/#/import` som tar emot JSON och sparar i IndexedDB.
- Mina gator: album per gata och kartor från tiden.
- Släkten: personkort och platser kopplade till församlingskartor, foton och gator.
- `scripts/gedcom-till-json.mjs` körs lokalt på Lelles dator: GEDCOM in, `private/slakt.json` ut, levande personer bortfiltrerade (född efter 1930 utan dödsdatum, och alla utan födelseår). Skriptet skriver aldrig personuppgifter till konsolen, bara antal.
**GRIND 5:** Fable-granskning av integriteten (fokus för grinden): inget privat i git, i `public/` eller i loggar.

## Steg 7 – Driftsättning och frys av julklappen (v51)
- Deploy enligt GRIND 2. PWA-ikon, namn och startskärm för `enkel`.
- Test på Android och Chromebook: installera som ikon, öppna utan nät (skalet ska fungera), bildladdning.
- Frys: tagga `enkel-v1.0` och gör bara buggrättningar därefter.
- A3-tryckfil för en karta över en av hans platser, om filupplösningen räcker.
**GRIND 6:** Lelle godkänner julversionen.

## Steg 8 – Här, version 1 (bara standard, v51 eller januari)
- Geolocation → omvänd geokodning (Nominatim, cache, strypning) → bilder från gatan. Fallback: välj gata.

## Steg 9 – Georeferering (januari 2027)
- Börjar med nätverkstestet (HAR) av Jämför kartor. Väg A: befintliga lager. Väg B: egen georeferering av 1855, 1909 och 1733 med kontrollpunkter i QGIS eller GDAL, egna tiles.
**GRIND 7:** välj väg A eller B.
- Därefter: Kartan under fötterna, Tona mellan åren, Försvunnet Stockholm, Promenader, kartprickar i Mitt Stockholm.

## Spårbarhetsrad (slutet av varje session)
`Byggt: <vad> · Var: <repo>/<gren>/<commit> · Version: <datum> · Nästa: steg <n>`
