# Tidslager – produktspec

Version 1.1, 2026-11-15 (v1.0 + GRIND 0, se `docs/FABLE-GRANSKNING.md` och `docs/BESLUT.md`). Källa: planeringsdokumentet "Kartappen till svärfar – idéer och plan" (Claude Doc) och tråden i projektet STOCKHOLM HISTORIA.

## 1. Idé

Små tidsresor i Stockholm när och var man vill. Kartor från 1625 till idag, foton, texter och egna platser, lagrade ovanpå varandra. Huvudscenariot för Tidslager är mobilen ute på stan. Profilen `enkel` är en lugn bläddrarversion för en äldre användare hemma.

## 2. Struktur: startskärm + fyra lägen

Startskärm: **Dagens tidsresa**. En karta eller bild, 2–4 rader text, länk till posten. Byts varje dag från en kurerad lista i `content/dagens/`.

| Läge | Grenar | standard | enkel | Georeferering |
| --- | --- | --- | --- | --- |
| 1. Här | Bilder härifrån (gatunamn från position), Kartan under fötterna, Promenader, På väg förbi | Ja | Nej | Bara Kartan under fötterna |
| 2. Då och nu | Platsens tidslinje, Tona mellan åren, Försvunnet Stockholm | Ja | Bara tidslinjen | Tona och Försvunnet |
| 3. Arkivet | Kartboken, Kartmakarna, Kartdetektiven, Utskrift | Ja | Kartboken och Kartmakarna | Nej |
| 4. Mitt Stockholm | Mina gator, Släkten i Stockholm, Minnen, Sparat | Ja | Mina gator och Släkten, fylls från importen på enheten, ingen redigering | Bara kartprickar |

Varje gren är en egen route och en egen mapp i `src/modes/<läge>/<gren>/`. En gren som profilen inte har syns inte alls. Vilka knappar startskärmen i `enkel` visar styrs av `profile.homeButtons` (se types.ts).

## 3. Innehåll per gren (v1)

- **Kartboken:** alla 476 kartor (`typ = Karta`). Lista i tidsordning med årtal stort, filter på område. Sortering på `year.from`. Rekonstruktionskartor (avbildad tid, t.ex. 1300) får ett eget filter "Rekonstruerade kartor" efter jul. Kartvyn visar **zoombilden** (`zoom`, ca 3000 px JPG, se §5) med pinch zoom, och `bild` om zoombild saknas. Under bilden: titel, år (`tid` ordagrant), upphov, institution, objekt-ID, licens, beskrivning, länk till posten och en knapp "Öppna originalet" som öppnar `huvudfil` i ny flik med filtyp och storlek. `huvudfil` laddas aldrig i `<img>`. I listor visas `bild`.
- **Kartmakarna:** en sida per **person** med minst 3 kartor (gruppera på normaliserat `upphov`, se BYGGSEKVENS steg 3). Kort text från `content/kartmakare/`, sedan kartorna. Myndigheter och kontor (t.ex. Stadsingenjörskontoret, Stadsmätningsavdelningen, Stadsbyggnadskontoret) får inga egna sidor, utan samlas på en sida "Kartverk och kontor" med en rad per myndighet och dess kartor. "Okänd" utesluts.
- **Platsens tidslinje:** områden definieras i `scripts/lib/areas.mjs` (mönster), `profile.defaultAreas` (vilka som visas) och `sv.json` (namn), se BESLUT 2026-12-13. v1: Gamla stan, Södermalm, Östermalm, City (regex-mönster i BYGGSEKVENS steg 1). Tidslinje som blandar kartor och foton, äldst först, gruppering per årtionde. Årtiondena laddas ett i taget.
- **Mina gator:** gator och platser **enbart från privat import** (`mina-platser.json`). Profilen innehåller aldrig gatunamn eller adresser. Per gata: fotoalbum i tidsordning (träff på gatunamn i titel, plats, beskrivning) och helstadskartor från tiden. Exakta adresser och fler platser (kvarter, byggnader, platser som inte är gator) kan tillkomma; formatet ska tåla det utan kodändring.
- **Släkten i Stockholm:** personer från `private/slakt.json` (se types.ts). Källa: GEDCOM via skript, eller en manuell lista (`source: 'manual'`) om GEDCOM inte finns senast 2026-12-04. Mängden är okänd: allt från ett fåtal personer till hundratals, med eller utan bilagor (skannade dokument, foton). Gränssnittet ska fungera i båda ändarna: lista med sökning först när antalet passerar 20. Personkort: namn, år, platser med församling, kvarter eller adress, bilagor. Per plats: församlingskarta från samma tid (Küsel 1847–52 när det passar), foton och texter från kvarter eller gata. Levande personer finns aldrig i filen.
- **Bilder härifrån (bara standard):** Geolocation API → gatunamn via omvänd geokodning (Nominatim, max 1 anrop per 10 s och användare, cache per 50 m) → samma gatumatchning som Mina gator. Fallback: välj gata ur lista. Krav enligt Nominatims användarpolicy: identifierande Referer, attribution "© OpenStreetMap-bidragsgivare" i vyn, ingen autocomplete.
- **Kartan under fötterna (bara standard, steg 9):** välj en inpassad karta, tryck "Visa var jag är", så visas en nål på zoombilden med en ring för osäkerheten (kartans medelavvikelse och telefonens noggrannhet tillsammans). Kontrollpunkterna ligger i `public/data/georef/<id>.json` med koordinater ur OpenStreetMap (OSM-id per punkt, aldrig ur stadens kartlager), och omvandlingen räknas fram på enheten (`src/georef/`). Pilot: 1855 (9736), 12 punkter, affin, medelavvikelse 26 m. Punkterna sätts i det dolda verktyget `#/georef/<id>` (bara utvecklingsservern).
- **Tona mellan åren (bara standard, steg 9):** alla par av inpassade kartor som täcker samma mark. Den mer detaljerade kartan är botten, den andra läggs ovanpå med en CSS-matris (`src/georef/overlay.ts`, minsta kvadrat genom 5 × 5 punkter) och tonas med ett reglage från äldst till nyast. Båda kartornas källfält visas. Par från samma år visas inte. Inpassade 2026-12-24: 1855 (9736, 26 m), 1909 översikt "Gustaf Adolfs torg" (31552, 5 m), 1909 "Staden inom broarna" (31557, 5 m).
- **På väg förbi (bara standard, steg 9):** "Visa kartor härifrån" följer positionen och listar kartor vars `pins` ligger inom 250 m (annars 1 000 m), närmast först, högst 30, med texten "Stockholmskällans markering, ungefär N m härifrån". Inga nätanrop: punkterna ligger i `kartor.json`. Senaste positionen hålls bara i minnet så att Tillbaka från en karta visar samma lista.
- **Sparat (bara standard):** knappen "Spara" under en karta eller bild (i `ItemFacts`, visas bara när profilen har grenen `sparat`). Listan ligger i webbläsarens localStorage (`tidslager.sparat`: id, titel, år, miniatyr och rutten den sparades från), synkas inte och skickas aldrig.
- **Utskrift (bara standard, grenen `utskrift` och `features.print`):** samma lista som Kartboken, sedan en utskriftsvy med zoombilden och källraden (titel, år, upphov, institution, objekt-ID, licens, länk till posten). A4 eller A3, stående eller liggande efter kartans form (`@page` sätts bara på den skärmen). Stora tryck ur huvudfilen görs med `npm run a3`.
- **Försvunnet Stockholm (bara standard):** platser som inte finns kvar, en fil per plats i `content/forsvunnet/` (godkänd) eller `content/forsvunnet-utkast/` (bara utvecklingsservern), typ `VanishedPlace`. Text på 2–4 meningar bara ur de angivna posternas fält, kontrolleras med `npm run forsvunnet:kontroll`. Varje post visas med bild och alla källfält. När platsen står utskriven på en inpassad karta får den en nål där kartans egen etikett står (`onMap.mapLabel`). Godkännande: flytta filen till `content/forsvunnet/` och sätt `approved: true`.
- **Promenader (bara standard):** en fil per promenad i `content/promenader/` (godkänd) eller `content/promenader-utkast/` (bara utvecklingsservern), typ `Walk`. Stoppen ligger på en inpassad karta, numrerade, med nål där kartans egen etikett står. Varje stopp har en bild och 2–4 meningar ur postens fält (`npm run promenader:kontroll`). Den egna positionen kan visas på samma karta. Längden räknas fågelvägen mellan stoppen.
- **Kartdetektiven (bara standard):** en förstorad detalj (4 gånger, nära mitten) ur en slumpvis karta och tre årtal att välja mellan, minst 15 år isär. Bara kartor med zoombild och en datering inom 10 år spelas (328 av 476). Svaret visar kartan med alla källfält och länk till Kartboken. Poängen finns bara medan skärmen är öppen.
- **Minnen:** efter jul, se BYGGSEKVENS.

## 4. Design

- Två teman, ljust och mörkt, följer systemet när profilen tillåter det (`features.darkTheme`). `enkel` är alltid ljus (GRIND 1). Färger och typografi bara som tokens i `src/theme/tokens.json`. Kartbilderna är huvudsaken. Gränssnittet är lugnt och varmt, med papper och bläck snarare än teknik.
- **standard:** mobil först. Nederkant med fyra lägesknappar, startskärm som kort. Desktop: två kolumner.
- **enkel:** ingen nederkant med flikar. Startskärmen visar Dagens tidsresa och under den 4 stora knappar med text: Kartboken, Platser (= Platsens tidslinje), Kartmakarna, Mitt Stockholm. Varje skärm har en stor Tillbaka-knapp överst till vänster och rubrik med var man är. Textskala 1.25, touchytor ≥ 56 px, kontrast WCAG AA minst, gärna AAA för brödtext. Inga svepgester som enda väg, inga modala dialoger, inga inställningar synliga.
- Laddning: visa `bild` direkt och byt till zoombilden när den laddats. Fel vid bildladdning visar en vänlig text, aldrig en tom ruta.

## 5. Data

- Källa: `data/raw/poster.jsonl` (34 096 poster, 28 fält per post, hämtade av Lelles skript 2026-11-14, tolka v2.1). Fältfördelning och mätvärden: `docs/FABLE-GRANSKNING.md`, GRIND 0.
- `scripts/build-data.mjs` gör små kataloger i `public/data/`: `kartor.json` (lista utan beskrivning), `kartor/<id>.json` (alla fält), `kartmakare.json`, `omraden/<id>/index.json` (antal per årtionde) och `omraden/<id>/<årtionde>.json`, `gator/index.json` och `gator/<slug>.json`. **Ingen fil över 500 KB.** Långa listor delas i sidor under 400 KB: första filen har `pages` med namnen på de övriga (`<namn>-2.json` ...). Poster utan årtal ligger i årtiondet `okand`. `omraden/*` och `gator/*` innehåller bara poster med `bild` och typerna Karta, Foto, Bildkonst, Ritning. Litteraturtips, Ljud, Film och Föremål ingår inte i v1.
- `gator/<slug>.json` genereras för alla gator med ≥ 5 poster, inte bara mottagarens, så att det publika bygget inte avslöjar vilka gator som är hans.
- Årtal: `year` tolkas ur `tid`. När `tid` är "-" eller tom används `skapad`. `tid` visas alltid ordagrant som `label`. Tresiffriga och negativa år ("600 till 800", "-3700 till -2500") tolkas, inget kraschar.
- URL:er: byggskriptet kör `encodeURI` på `bild` och `huvudfil` (okodade blanksteg finns).
- **Zoombilder (beslut GRIND 0, alternativ B):** alla 476 kartor får en zoombild på ca 3000 px långsida, JPG, kvalitet ca 80. PDF-huvudfiler (334) renderas lokalt, JPG/PNG-huvudfiler över 3000 px skalas ned (t.ex. 10637×7254, 43,9 MB). Görs av `scripts/rendera-kartor.mjs` på Lelles dator. Filerna hamnar i `data/zoom/` (gitignored, beräknat 300–500 MB) och laddas upp till hostingen separat, aldrig via git. Katalogen får fältet `zoom` med filnamnet `<id>.jpg`. Basadressen ligger på ett ställe i `src/`.
- Gatuindex: extrahera gatunamn ur `titel`, `plats_ovriga` och `beskrivning` med mönster för -gatan, -vägen, -gränd, -torget, -backen, -plan, -bron, -kajen. Normalisera (gemener, å/ä/ö kvar, slug med ascii). Kända fällor: "Storabältgatan" är nuvarande Wittstocksgatan, inte Bältgatan. Prefixmatchning får inte ge falska träffar ("Bältgatan" ≠ "Storabältgatan"). **Helord definieras med Unicode-lookaround, aldrig `\b`:** `new RegExp('(?<![\\p{L}\\p{N}])' + escape(namn) + '(?![\\p{L}\\p{N}])', 'iu')`. Samma konstruktion för områdesmönstren.
- Typer: `docs/types.ts`.

- **Kartpunkter (`pins`, steg 9):** Stockholmskällans egna markeringar för kartposter (`getmappin`), hämtade en gång med `npm run fetch:mappins`. De är redaktionella platsmarkeringar, inte mätta lägen. När de visas står det alltid "Stockholmskällans markering, ungefär här", och varje prick länkar till kartans post med alla källfält (GRIND 7-tillägg 2026-12-23).

## 6. Hosting, offline och privata data

- Repot är privat (`lellehubo-ux/tidslager`), eftersom produkten kan bli säljbar. GitHub Pages kräver i så fall en betald GitHub-plan. Alternativet är Cloudflare Pages, som är gratis med privat repo. Valet görs vid GRIND 2, och ska också lösa var zoombilderna (300–500 MB, utanför git) ligger.
- Bilder från Stockholmskällan direktlänkas. Mätt 2026-11-15: filadresserna svarar 302 till `sklivedata.blob.core.windows.net` och sedan 200 med `Access-Control-Allow-Origin: *`. Bekräftas i webbläsare i steg 2. Service worker och eventuell CSP tillåter båda värdnamnen.
- PWA: skalet och katalogens indexfiler (`kartor.json`, `kartmakare.json`, `omraden/*/index.json`, `gator/index.json`) förcachas. Övriga katalogfiler cachas vid första användning, StaleWhileRevalidate (GRIND 1). Mönstren ligger i `src/pwa/cacheRules.ts`. Bilder från `stockholmskallan.stockholm.se`, `sklivedata.blob.core.windows.net` och zoombildernas värd cachas vid körning, CacheFirst, max 300 poster, 60 dagar.
- Privata data importeras på enheten: en dold importsida (`/#/import`) finns i båda byggena men länkas inte från gränssnittet. Den tar emot `slakt.json`, `mina-platser.json` och bilagor och sparar i IndexedDB (bilagor som blobbar). Efter import anropas `navigator.storage.persist()`, och sidan visar antal importerade poster, aldrig innehåll. Privata filer skickas aldrig över nätet och loggas aldrig. Samma gäller positionen i Kartan under fötterna: den finns bara i minnet medan skärmen är öppen och hamnar aldrig i rutten, i lagring, i loggar eller i ett nätanrop (Bilder härifrån skickar den till Nominatim, se §3). Lelle gör importen på svärfars enhet vid överlämningen och behåller en kopia av importfilerna i `private/` för ominstallation.

## 7. Öppna frågor som påverkar senare steg

- Georeferering: avgjord vid GRIND 7 (2026-12-23, BESLUT.md). Jämför kartor bygger på stadens lager `WMS_UTBF_<år>` (WMS och WMTS, CORS `*`), men licensen förbehåller alla rättigheter, så de används inte utan skriftligt medgivande. WMTS finns bara i EPSG:3011/5850; WMS i 3857 kräver `TILED=false`. Vi georefererar själva (väg B1). Kartpunkterna för `pa_karta`-posterna hämtas en gång med `npm run fetch:mappins` (`getmappin`, EPSG:3011 med X = northing) och ligger som `pins` i katalogen.
- Djupzoom bortom 3000 px (egna tiles): efter jul.
- Släktprogram och exportformat hos svärfar: okänt. GEDCOM föredras, manuell lista som reserv. Mängd och bilagor okända; slutligt omfång för jul bestäms 2026-12-04.
