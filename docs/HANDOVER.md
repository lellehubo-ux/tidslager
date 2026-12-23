# Handover – Tidslager

Uppdaterad 2026-12-14 (skriven ursprungligen 2026-11-29 inför kontobyte till lellehubo@gmail.com). Inga privata data i filen.

## Läge

Steg 1–7 är byggda. GRIND 6 pågår: Fable godkände med ändringar, alla åtgärder och frågorna 1–4 är klara (BESLUT 2026-12-14). Båda byggena är utlagda från `ad71cd2` (2026-12-15), webbläsarprovet av en testagent är gjort och två fel är rättade. GRIND 6 godkänd 2026-12-15 och `enkel` är fryst: taggen `enkel-v1.0` pekar på `ad71cd2`. Därefter bara buggrättningar i enkel. Kvar (medveten avvikelse, BESLUT 2026-12-15): Lelles prov på riktig enhet enligt `docs/PROV-CHROMEBOOK.md`.

- Tester gröna, typkontrollen ren, `kurera:kontroll` 0 problem.
- Steg 6: dold importsida `/#/import`, Mina gator, Släkten. Koden för importen ligger i `src/personal/` (inte `src/private/`: `.gitignore`-regeln `private/` matchar på alla nivåer). Mallar i `scripts/mallar/`, `npm run slakt` gör `private/slakt.json` och `private/mina-platser.json`. Ingen GEDCOM-fil finns än.
- Gamla kopian `src/private/` är borttagen (2026-12-14).
- Kureringen är klar (2026-12-14): Dagens tidsresa 30 godkända, kartmakartexterna 14 godkända, inga utkast kvar. Syns i appen efter nästa deploy.
- Mallarna i `private/` är skapade men inte ifyllda. Ingen deadline: datan importeras på enheten och påverkar inte bygget.

### Kvar (rör inte utan Lelles besked)
- Ej provat på riktig enhet: nyp-zoom, trackpad, Tillbaka-position, cachestatus (`zoom` 200, `bilder` 0). Ligger i steg 7 (BESLUT 2026-12-13).
- Institutioner med olika stavning är inte sammanslagna (hör till kureringen).
- Fables "kan vänta" från steg 4–5: 9–13 (fokus efter sista Visa fler, originalknapp på foton, tal i bokstäver, typ i länken, äldre småpunkter).
- Båda byggena är utlagda med `scripts/deploy.ps1`:
  - standard: https://lellehubo-ux.github.io/tidslager-app/
  - enkel ("Kartor"): https://lellehubo-ux.github.io/tidslager-enkel/
  - zoombilder: https://lellehubo-ux.github.io/tidslager-zoom/

## Repon och konto

Källa `lellehubo-ux/tidslager` (publik), deploy-repon `tidslager-app`, `tidslager-enkel`, `tidslager-zoom` (alla publika, GitHub Pages). `gh` var inloggad som `lellehubo`, collaborator utan admin. **Efter kontobyte:** kör `gh auth status`, kontrollera att kontot har skrivrätt till de fyra repona och att `git config user.name/user.email` stämmer. Deploy-skriptet och pushar behöver det. Valvet i `~/.claude/secrets` påverkas inte av Claude-kontot.

## Gör härnäst

1. ~~Lelle kurerar~~ klart 2026-12-14.
2. **Lelle fyller mallarna när det passar:** `private/slakt-mall.json` och `private/mina-platser-mall.json` finns, fyll i, ta bort exemplen, kör `npm run slakt` igen. Bilagor i `private/bilagor/`. GEDCOM-skriptet bara om en GEDCOM-fil finns senast 2026-12-16.
3. **Steg 7:** deploy (`scripts/deploy.ps1`), import på mottagarens Chromebook enligt BYGGSEKVENS steg 7 (USB-minne, installera som ikon före importen), A3-fil (`npm run a3 -- <kart-id>`), GRIND 6.
4. **Lelle testar på riktiga enheter** (steg 7) (kan inte göras av Claude): följ `docs/PROV-CHROMEBOOK.md` (Chromebook och Android) och logga resultatet i `docs/BESLUT.md`.
   - **Efter en buggrättning efter frysen:** appen hämtar nya versionen vid nästa start och visar den vid starten därefter (autoUpdate, skipWaiting). Be mottagaren stänga och öppna appen två gånger.
   - **Var buggrättningen görs:** bara på grenen `enkel-1.x` (från `enkel-v1.0`), med enbart rättningen cherry-pickad. Bygg aldrig enkel från main: ItemFacts och DecadeScreen är delade och ändrade i `c31f011` (BESLUT 2026-12-23).
6. **Steg 9 (GRIND 7 besvarad 2026-12-23, se BESLUT):** hybrid, egen georeferering av 1909, 1855, 1733 med `src/georef/`. Brevet till staden väntar. `pa_karta`-koordinater hämtas en gång vid bygget. Första åtgärder: punkt 6 i GRIND 7-underlaget i FABLE-GRANSKNING.md.
5. Kvarvarande Fable-punkter ("kan vänta"): se listan ovan och GRIND 5 i FABLE-GRANSKNING.md.

## Datum

- 2026-12-16: sista dag för GEDCOM-fil, annars bara manuell mall.
- 2026-12-20: `enkel` fryses och ska vara klar som julklapp.

## Beslut och fällor att känna till

- **Bilder och CORS:** Stockholmskällans miniatyrer saknar CORS-header, så de laddas utan `crossOrigin` och cachas som opaka svar (status 0, cachen `bilder`, max 50 poster). Zoombilderna på `tidslager-zoom` har `Access-Control-Allow-Origin: *`, laddas med `crossOrigin="anonymous"` och cachas med status 200 (cachen `zoom`). Avvikelsen från steg 2-instruktionen är loggad i BESLUT.md.
- **Länkar i enkel:** externa länkar öppnas i samma flik (profilflaggan `features.externalLinksInNewTab`, standard true, enkel false).
- **Tillbaka:** `backPath` i `src/nav/routes.ts` läser `profile.homeButtons`, ingen profilgren i komponenterna (hård regel 5).
- **Deploy:** `.\scripts\deploy.ps1` (eller `-Only enkel`). Kör tester, bygger, klonar deploy-repot, vanlig commit och push. Aldrig force-push (blockeras). Pages kan inte slås på via API utan admin.
- **Privat data:** filtret för levande personer finns bara i `src/personal/living.ts` (skriptet kör det via Nodes type stripping, Node 22.18 eller senare). Loggar bara feltyp (`errorName`), aldrig meddelanden. Id:n och rutter är neutrala nummer (`p1`, `plats1`, `gata-0`), eftersom mottagarens Chrome synkar historiken. Skalkommandon mot sökvägar med "private" stoppas av behörighetsregeln: använd Read/Edit/Write.
- **Servrar på Windows:** att stoppa en bakgrundsuppgift stänger bara skalet, inte Node-processen. Porten (5199, 4310) blir upptagen; stäng med `taskkill /PID <pid> /T /F` efter `netstat -ano`.
- **Skalfällor:** skriv filer med Write/Edit, inte heredocs med backticks eller backslashes i bash (korrumperade BESLUT.md och regexar tidigare).

## Arbetssätt (påminnelse)

Läs CLAUDE.md först. Ett byggsteg per session. Vid varje GRIND: kör `fable-grindvakt` före frågan till Lelle, logga utlåtandet ordagrant överst i `docs/FABLE-GRANSKNING.md`. Commits på engelska, conventional commits, avslutas med Co-Authored-By-raden. UI-texter i `src/i18n/sv.json`, inget långt tankstreck.

## Spårbarhet

- Byggt: Kartboken (lista, områdesfilter, kartvy med zoombild och nyp-zoom), Kartmakarna (normalisering, 14 personsidor, Kartverk och kontor, utkasttexter) · Var: lellehubo-ux/tidslager/main/d00e6b8 (fixar `deb774b`, GRIND 4 `8b26f7b`) · Version: 2026-11-30 · Nästa: steg 4
- Byggt: Dagens tidsresa, 27 nya utkast (30 totalt), kandidatfilter, faktakontroll (`npm run kurera:kontroll`) och kureringssida (`npm run kurera`) · Var: lellehubo-ux/tidslager/main (commit efter `b04b4e6`) · Version: 2026-11-30 · Nästa: Lelle godkänner, sedan steg 5
- Byggt: Platsens tidslinje (område, årtionden, 60 rader i taget, kartor och foton blandade, fotovy med källfält), datafil per berättelse i Dagens tidsresa, kurering av kartmakartexter, fast rubrikrad med Tillbaka · Var: lellehubo-ux/tidslager/main/8030b6b (fixar `01bc938`, `9995494`, `f3fb0e5`) · Version: 2026-12-13 · Nästa: Lelle kurerar, sedan steg 6
- Byggt: Mitt Stockholm och Släkten (dold import till IndexedDB med persist, Mina gator med album och kartor från tiden, Släkten med sökning, personkort, församlingskartor och bilagor, mallar och `npm run slakt`), GRIND 5-åtgärder · Var: lellehubo-ux/tidslager/main/371fc62 (GRIND 5-fixar i commit efter) · Version: 2026-12-14 · Nästa: Lelle fyller mallarna och kurerar, sedan steg 7
- Byggt: steg 7, A3-skript (`npm run a3`), provchecklista för Chromebook och Android, egen ikon för enkel, deploy med källcommit, GRIND 6-åtgärder · Var: lellehubo-ux/tidslager/main/c9c4022 · Version: 2026-12-14 · Nästa: deploy, enhetsprov, GRIND 6-godkännande och tagg enkel-v1.0, sedan steg 8
- Byggt: Tillbaka stegar bakåt i historiken (historyStack), radbrytning av långa källänkar, webbläsarprov av testagent · Var: lellehubo-ux/tidslager/main/ad71cd2 (utlagd 2026-12-15) · Version: 2026-12-15 · Nästa: Lelles enhetsprov, GRIND 6-godkännande, tagg enkel-v1.0 på ad71cd2
- Byggt: GRIND 6 godkänd, enkel fryst · Var: lellehubo-ux/tidslager, tagg enkel-v1.0 = ad71cd2 · Version: 2026-12-15 · Nästa: enhetsprov (buggrättningar vid behov), sedan steg 8
- Byggt: steg 8, Bilder härifrån (position → Nominatim → gatans album, fallback Välj gata) · Var: lellehubo-ux/tidslager/main (commit efter c05de0f) · Version: 2026-12-15 · Nästa: deploy -Only standard, Lelle provar på telefon, sedan steg 9 (januari)
- Byggt: OSM-attribution med länk till upphovsrätten, A3-titel utan dubbelt årtal, test för zoomvärden, fokus efter sista Visa fler, Öppna originalet dolt när full = thumb, talord i faktakontrollen, manifestfärg ur tokens, ikoner förcachas en gång · Var: lellehubo-ux/tidslager/main/c31f011 · Version: 2026-12-23 · Nästa: deploy -Only standard när Lelle vill
- Byggt: georefereringsmatematik för steg 9 (Helmert, affin, polynom, bakåtfunktion, residualer, avvisad indata) i src/georef/, inget UI · Var: lellehubo-ux/tidslager/main/7935350 · Version: 2026-12-23 · Nästa: steg 9 UI (nålar och precision)
- Byggt: GRIND 7 besvarad (hybrid B1, brev väntar, pa_karta-koordinater ja), Fables kodgranskning GODKÄND och Bör 1–3 genomförda (enkel-regel, src/georef/types.ts, rättade API-namn) · Var: lellehubo-ux/tidslager/main (commit efter 3b07cdc) · Version: 2026-12-23 · Nästa: steg 9, författarverktyg för kontrollpunkter och georeferering av 31530 (1909)
- Byggt: steg 9 del 1, Kartan under fötterna (1855 med 12 kontrollpunkter, nål och osäkerhetsring, bara standard), dolt verktyg #/georef/<id>, kartpunkter (pins) för 361 kartor via fetch:mappins och SWEREF-omräkning, Fable-åtgärder · Var: lellehubo-ux/tidslager/main (commit efter 0fc667b) · Version: 2026-12-23 · Nästa: fler georefererade kartor, Tona mellan åren
- Byggt: steg 9 del 2, 1909-bladet Staden inom broarna inpassat (5 m), Tona mellan åren (1855 över 1909 med reglage) · Var: lellehubo-ux/tidslager/main (commit efter 8ffd8d3) · Version: 2026-12-23 · Nästa: På väg förbi, Sparat
- Byggt: På väg förbi (kartor markerade nära positionen, uppdateras medan man går, bara standard) · Var: lellehubo-ux/tidslager/main (commit efter fd66e94) · Version: 2026-12-23 · Nästa: Sparat
- Byggt: Sparat (Spara under kartor och bilder, lista i Mitt Stockholm, bara localStorage, bara standard) · Var: lellehubo-ux/tidslager/main (commit efter 0a80727) · Version: 2026-12-23 · Nästa: Utskrift i appen
- Byggt: Utskrift i appen (A4/A3, zoombild med källrad, bara standard) · Var: lellehubo-ux/tidslager/main (commit efter 1802676) · Version: 2026-12-23 · Nästa: Försvunnet Stockholm och Promenader (utkast), Fable-granskning
- Byggt: Försvunnet Stockholm (9 utkast ur källtexterna, 2 med nål på 1855-kartan, faktakontroll forsvunnet:kontroll, bara standard) · Var: lellehubo-ux/tidslager/main (commit efter b2437c0) · Version: 2026-12-23 · Nästa: Lelle granskar utkasten; Promenader; Fable-granskning av nattens arbete
- Byggt: Promenader (en utkastpromenad i Gamla stan på 1909-bladet, 7 stopp, egen position, bara standard) · Var: lellehubo-ux/tidslager/main (commit efter 00f36f3) · Version: 2026-12-24 · Nästa: Fable-granskning av natten, Lelle granskar utkasten
- Byggt: Kartdetektiven (gissa årtalet ur en kartdetalj, 328 spelbara kartor, bara standard) · Var: lellehubo-ux/tidslager/main (commit efter 7fd8ee4) · Version: 2026-12-24 · Nästa: Fable-granskning av natten, Minnen
- Byggt: Fable-åtgärder för natten (Tona-ordning, Katarinahissen, På väg förbi glömmer position, Sparat, Utskrift), 1909 översiktsblad 31552 inpassat (5 m), mappen da-och-nu · Var: lellehubo-ux/tidslager/main (commit efter 34063c7) · Version: 2026-12-24 · Nästa: Lelle svarar på Fables fyra frågor och granskar utkasten
