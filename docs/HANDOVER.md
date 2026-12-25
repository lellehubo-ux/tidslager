# Handover – Tidslager

Uppdaterad 2026-12-25 (premiumutseendet utlagt), tidigare 2026-12-24 efter nattens agentarbete (skriven ursprungligen 2026-11-29 inför kontobyte till lellehubo@gmail.com). Inga privata data i filen.

## Läge

**enkel** är fryst sedan 2026-12-15 (tagg `enkel-v1.0` = `ad71cd2`, utlagd). Buggrättningar bara på grenen `enkel-1.x`.

**standard** har fått steg 9 och resten av grenarna natten 2026-12-23/24 (allt pushat till main, **utlagt 2026-12-25 från `658af32`**, med premiumutseendet ur UX-översynen):
- **Kartan under fötterna:** nål med egen position och osäkerhetsring på inpassade kartor: 1855 (26 m), 1909 översikt "Gustaf Adolfs torg" (5 m), 1909 "Staden inom broarna" (5 m). Kontrollpunkter i `public/data/georef/`, dolt verktyg `#/georef/<id>` på utvecklingsservern.
- **Tona mellan åren:** 1855 över 1909 med reglage (två par).
- **På väg förbi:** kartor som Stockholmskällan markerat nära där du går (`pins`, 361 kartor, hämtade med `npm run fetch:mappins`).
- **Promenader:** ett utkast, Gamla stan på 1909-bladet, 7 stopp.
- **Försvunnet Stockholm:** 9 utkast, två med nål på 1855-kartan.
- **Kartdetektiven:** gissa årtalet ur en kartdetalj.
- **Sparat** (bokmärken i webbläsaren) och **Utskrift** (A4/A3 med källrad).
- Tester 276 gröna, typkontrollen ren, `kurera:kontroll`, `forsvunnet:kontroll` och `promenader:kontroll` 0 problem.

### Väntar på Lelle
1. **Granska utkasten:** `content/forsvunnet-utkast/` (9) och `content/promenader-utkast/` (1). Syns bara med `npm run dev`. Godkänn genom att flytta filen till `content/forsvunnet/` respektive `content/promenader/` och sätta `approved: true`.
2. **Provisoriska tolkningar** (överst i BESLUT.md): På väg förbi, Sparat, Utskrift, Försvunnet, Promenader, Kartdetektiven. Ändra det som inte stämmer med vad du menade.
3. **Fables frågor** (de två översta posterna i FABLE-GRANSKNING.md): punkter utan kartetikett (Oxenstierna m.fl.), rubriken "Klarakvarteren", vart Spara leder, kartprickar i Mitt Stockholm, promenadens bilder 1681–2011, kopior i Kartdetektiven.
4. **Minnen** är inte byggd (Lelle 2026-12-24: ok att vänta). Privat data, du väljer format när det blir aktuellt.
5. ~~Deploy av standard~~ klart 2026-12-25 (`658af32`, premiumutseendet). Prova på telefonen ute: Kartan under fötterna, På väg förbi, Promenader.
6. Brevet till staden om kartlagren väntar (GRIND 7 fråga 2).

### Kvar sedan tidigare
- Ej provat på riktig enhet: nyp-zoom, trackpad, Tillbaka-position, cachestatus. Enkel enligt `docs/PROV-CHROMEBOOK.md`.
- Institutioner med olika stavning är inte sammanslagna.
- 1733 (8560) är inte inpassad: kyrkorna är bokstäver i en teckenförklaring i 3000 px. Bladet Södra stationen hoppades över (för få säkra landmärken).
- Byggena:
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
- Byggt: Fable-åtgärder för Promenader och Kartdetektiven (daterad, förladdning, årtalsknappar, titel och år under promenadbilder, På väg förbi glömmer position), handover för morgonen · Var: lellehubo-ux/tidslager/main (commit efter 4c4bc8b) · Version: 2026-12-24 · Nästa: Lelle granskar utkast och provisoriska tolkningar, deploy standard
- Byggt: premiumutseende för standard (UX-översynen punkt 1–21): profilfältet `look`, `src/theme/premium.css`, ZoomShell med helskärm, FeatureCards, faktaruta, desktop med sidospalt · Var: lellehubo-ux/tidslager/main (commit efter `780dcd1`) · Version: 2026-12-24 · Utlagt 2026-12-25 · Nästa: Lelle tittar på telefon och desktop; UX-punkt 22–25 och rest av 17 och 20
