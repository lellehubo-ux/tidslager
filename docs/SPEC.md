# Tidslager – produktspec

Version 1.0, 2026-11-15. Källa: planeringsdokumentet "Kartappen till svärfar – idéer och plan" (Claude Doc) och tråden i projektet STOCKHOLM HISTORIA.

## 1. Idé

Små tidsresor i Stockholm när och var man vill. Kartor från 1625 till idag, foton, texter och egna platser, lagrade ovanpå varandra. Huvudscenariot för Tidslager är mobilen ute på stan. Profilen `enkel` är en lugn bläddrarversion för en äldre användare hemma.

## 2. Struktur: startskärm + fyra lägen

Startskärm: **Dagens tidsresa**. En karta eller bild, 2–4 rader text, länk till posten. Byts varje dag från en kurerad lista i `content/dagens/`.

| Läge | Grenar | standard | enkel | Georeferering |
| --- | --- | --- | --- | --- |
| 1. Här | Bilder härifrån (gatunamn från position), Kartan under fötterna, Promenader, På väg förbi | Ja | Nej | Bara Kartan under fötterna |
| 2. Då och nu | Platsens tidslinje, Tona mellan åren, Försvunnet Stockholm | Ja | Bara tidslinjen | Tona och Försvunnet |
| 3. Arkivet | Kartboken, Kartmakarna, Kartdetektiven, Utskrift | Ja | Kartboken och Kartmakarna | Nej |
| 4. Mitt Stockholm | Mina gator, Släkten i Stockholm, Minnen, Sparat | Ja | Mina gator och Släkten, förifyllt, ingen redigering | Bara kartprickar |

Varje gren är en egen route och en egen mapp i `src/modes/<läge>/<gren>/`. En gren som profilen inte har syns inte alls.

## 3. Innehåll per gren (v1)

- **Kartboken:** alla 476 kartor (`typ = Karta`). Lista i tidsordning med årtal stort, filter på område. Kartvy med pinch zoom, titel, år, upphov, institution, licens, beskrivning, länk. Huvudfil laddas från Stockholmskällan (`huvudfil`), förhandsbild (`bild`) i listor.
- **Kartmakarna:** en sida per kartmakare med minst 3 kartor (gruppera på `upphov`, normalisera namn). Kort text från `content/kartmakare/`, sedan kartorna.
- **Platsens tidslinje:** områden i `content/platser/omraden.json`, v1: Gamla stan, Södermalm, Östermalm, City (regex-mönster finns i BYGGSEKVENS steg 1). Tidslinje som blandar kartor och foton, äldst först, gruppering per årtionde.
- **Mina gator:** gator från profil eller privat import. Per gata: fotoalbum i tidsordning (träff på gatunamn i titel, plats, beskrivning) och helstadskartor från tiden.
- **Släkten i Stockholm:** personer från `private/slakt.json` (se types.ts). Personkort: namn, år, platser med församling, kvarter eller adress. Per plats: församlingskarta från samma tid (Küsel 1847–52 när det passar), foton och texter från kvarter eller gata. Levande personer finns aldrig i filen.
- **Bilder härifrån (bara standard):** Geolocation API → gatunamn via omvänd geokodning (Nominatim, max 1 anrop per 10 s och användare, cache per 50 m) → samma gatumatchning som Mina gator. Fallback: välj gata ur lista.
- **Kartdetektiven, Utskrift, Promenader, På väg förbi, Tona, Försvunnet, Kartan under fötterna:** efter jul, se BYGGSEKVENS.

## 4. Design

- Två teman, ljust och mörkt, följer systemet. Färger och typografi bara som tokens i `src/theme/tokens.json`. Kartbilderna är huvudsaken. Gränssnittet är lugnt och varmt, med papper och bläck snarare än teknik.
- **standard:** mobil först. Nederkant med fyra lägesknappar, startskärm som kort. Desktop: två kolumner.
- **enkel:** ingen nederkant med flikar. Startskärmen visar Dagens tidsresa och under den 4 stora knappar med text: Kartboken, Platser, Kartmakarna, Mitt Stockholm. Varje skärm har en stor Tillbaka-knapp överst till vänster och rubrik med var man är. Textskala 1.25, touchytor ≥ 56 px, kontrast WCAG AA minst, gärna AAA för brödtext. Inga svepgester som enda väg, inga modala dialoger, inga inställningar synliga.
- Laddning: visa förhandsbild direkt och byt till huvudfil när den laddats. Fel vid bildladdning visar en vänlig text, aldrig en tom ruta.

## 5. Data

- Källa: `data/raw/poster.jsonl` (34 096 poster, hämtade av Lelles skript 2026-11-14, tolka v2.1).
- `scripts/build-data.mjs` gör små kataloger i `public/data/`: `kartor.json`, `kartmakare.json`, `omraden/<id>.json`, `gator/index.json` och `gator/<slug>.json`. Ingen katalogfil får vara större än 1 MB. Dela upp vid behov.
- Gatuindex: extrahera gatunamn ur `titel`, `plats_ovriga` och `beskrivning` med mönster för -gatan, -vägen, -gränd, -torget, -backen, -plan, -bron, -kajen. Normalisera (gemener, å/ä/ö kvar, slug med ascii). Kända fällor: "Storabältgatan" är nuvarande Wittstocksgatan, inte Bältgatan. Prefixmatchning får inte ge falska träffar ("Bältgatan" ≠ "Storabältgatan"). Matcha på hela ord.
- Typer: `docs/types.ts`.

## 6. Hosting

- Repot är privat, eftersom produkten kan bli säljbar och profiler kan innehålla personliga uppgifter. GitHub Pages kräver i så fall en betald GitHub-plan. Alternativet är Cloudflare Pages, som är gratis med privat repo. Valet görs vid GRIND 2.
- Privata data importeras på enheten: en dold importsida (`/#/import`) tar emot `slakt.json` och `mina-platser.json` och sparar i IndexedDB. Lelle gör importen på svärfars enhet vid överlämningen.

## 7. Öppna frågor som påverkar senare steg

- Georeferering: nätverkstest av Jämför kartor (HAR-fil) inte gjort. Avgör steg 9.
- Bildupplösning på huvudfiler: okänd. Avgör om djupzoom kräver egna tiles.
- Om Stockholmskällan tillåter direktlänkning av bilder från en annan domän (hotlinking): oprovat. Testas i steg 2. Fallback: hämta utvalda bilder lokalt med Lelles skript och lägg dem i hostingen.
- Släktprogram och exportformat hos svärfar: okänt. GEDCOM föredras.
