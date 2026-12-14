# Prov på Chromebook och Android – checklista (steg 7)

Skriven 2026-12-14, rättad efter GRIND 6. Lelle gör provet. Bocka av, skriv resultatet i kolumnen och för in det i `docs/BESLUT.md`. Inga privata uppgifter i den här filen.

Adress: https://lellehubo-ux.github.io/tidslager-enkel/ (appnamn "Kartor").

## A. Före provet (på din dator)

- [ ] Deployen är gjord och båda adresserna svarar (standard och enkel).
- [ ] `private/` innehåller `slakt.json`, `mina-platser.json` och `bilagor/`. Mallarna är inte ifyllda än: provet kan göras med exemplen i mallarna (`npm run slakt` skapar filerna), och då tar du bort dem igen i F5 och importerar riktiga data senare.
- [ ] Kopiera `private/` till ett **USB-minne**. Aldrig Google Drive, e-post eller chatt (SPEC §6).
- [ ] Ta med ett stort foto bland bilagorna (helst över 5 MB) för provet i E6.

## B. Installera som ikon (före importen)

| # | Gör | Förväntat | Resultat |
|---|-----|-----------|----------|
| B1 | Öppna adressen i Chrome. Tryck **Ctrl+Shift+R** en gång. | Överst Dagens tidsresa med bild, text, upphov och länk. Under den fyra stora knappar: Kartboken, Platser, Kartmakarna, Mitt Stockholm. | |
| B2 | Chrome-menyn (tre prickar) → Casta, spara och dela → **Installera sidan som app** (eller ikonen i adressraden). | Ikonen "Kartor" hamnar i hyllan och startmenyn. | |
| B3 | Stäng fliken. Öppna appen från ikonen. | Eget fönster utan adressrad. | |

## C. Cachestatus (DevTools)

Öppna appfönstret, tryck **Ctrl+Shift+I** → fliken **Application**.

| # | Gör | Förväntat | Resultat |
|---|-----|-----------|----------|
| C1 | Öppna två–tre kartor i Kartboken och vänta tills zoombilden syns. Bläddra i en lista med miniatyrer. | – | |
| C2 | Application → Cache storage → `zoom`. Klicka på en rad. | Status **200**. | |
| C3 | Cache storage → `bilder`. | Status **0** (opakt svar, väntat). Högst 50 rader. | |
| C4 | Service workers. | En aktiv service worker för `/tidslager-enkel/`. | |

## D. Import med USB-minnet

| # | Gör | Förväntat | Resultat |
|---|-----|-----------|----------|
| D1 | Sätt i USB-minnet. Öppna en **vanlig Chrome-flik** (det installerade fönstret saknar adressrad) och skriv hela adressen `https://lellehubo-ux.github.io/tidslager-enkel/#/import`. Fliken och appen delar lagring. | Sidan "Importera". | |
| D2 | Tryck "Välj filer". Markera **alla** filer på en gång: `slakt.json`, `mina-platser.json` och bilagorna (Ctrl+A i mappen). | Antal personer, platser och bilagor visas. Inga namn. | |
| D3 | Läs raden om lagringen. | **"Lagringen är beständig"**. Står det "inte beständig": appen är inte installerad, gör om B. | |
| D4 | Application → IndexedDB. | Databasen `tidslager-privat` finns. | |
| D5 | Application → Cache storage → gå igenom `zoom`, `bilder`, `katalog` och workbox-cachen. | Inga släktfiler, bilagor eller JSON från `private/`. | |
| D6 | Ta ut USB-minnet. Stäng fliken och öppna appen från ikonen. | Släkten och Mina gator visar datan. | |

## E. Användning (i appfönstret)

| # | Gör | Förväntat | Resultat |
|---|-----|-----------|----------|
| E1 | Kartboken → öppna en karta. **Nyp-zoom** på pekplattan (två fingrar isär). | Kartan zoomar mjukt, sidan i övrigt står still. | |
| E2 | Dra kartan med två fingrar / klicka och dra. | Kartan flyttas. | |
| E3 | Rulla långt ned i Kartboken, öppna en karta, tryck **Tillbaka**. | Listan står kvar på samma ställe. | |
| E4 | Samma sak i Platser (tidslinjen) efter "Visa fler". | Samma position. | |
| E5 | Släkten → en person → en bilaga → **Öppna dokumentet**. Gå tillbaka med **pilen i fönstrets överkant** eller **Alt+Vänsterpil** (appens Tillbaka-knapp finns inte på dokumentet). | Dokumentet öppnas i samma fönster, bakåt leder till personkortet. Finns ingen pil och fungerar inte tangenten: skriv det i resultatet, det avgör GRIND 6 fråga 2. | |
| E6 | Öppna det stora fotot. | Visas utan att appen hänger. | |
| E7 | Mina gator → en gata. | Album och kartor från tiden. | |
| E8 | Länken till Stockholmskällan. Gå tillbaka med pilen i fönstrets överkant eller Alt+Vänsterpil. | Öppnas i samma fönster, bakåt leder tillbaka till appen. Samma not som E5 om bakåtvägen saknas. | |

## F. Utan nät

| # | Gör | Förväntat | Resultat |
|---|-----|-----------|----------|
| F1 | Stäng av wifi. Stäng och öppna appen från ikonen. | Skalet startar, knapparna fungerar. Dagens tidsresa kan visa "Bilden kunde inte visas. Kontrollera att du är ansluten till internet" om dagens bild inte setts förut. Det är väntat, inget fel. | |
| F2 | Öppna Släkten och Mina gator. | Datan finns kvar. | |
| F3 | Öppna en karta du tittat på i C1. | Zoombilden syns ur cachen. | |
| F4 | Slå på wifi igen. | – | |
| F5 | Om provet gjordes med exempeldata: Importera → "Ta bort allt som är sparat här" → "Ja, ta bort allt". | Antalen blir noll. | |

## H. Android (telefon)

| # | Gör | Förväntat | Resultat |
|---|-----|-----------|----------|
| H1 | Öppna adressen i Chrome på telefonen. Meny → **Installera app** (eller "Lägg till på startskärmen"). | Ikonen "Kartor" på startskärmen. | |
| H2 | Öppna appen från ikonen. | Startskärmen som i B1. | |
| H3 | Kartboken → en karta → nyp-zoom med två fingrar. | Kartan zoomar, sidan står still. | |
| H4 | Tryck Tillbaka i appen, och sedan telefonens egen bakåtgest. | Båda leder ett steg bakåt. | |

## G. Efter provet

- [ ] Skriv resultatet (C2, C3, D3, E5, E8 och eventuella fel) i `docs/BESLUT.md`.
- [ ] A3-filen gjord: `npm run a3 -- <kart-id>`. Anteckna resultatraden (källa och dpi) i BESLUT.md.
- [ ] Rensa inte webbläsardata på Chromebooken efter importen av riktiga data: då försvinner släkten.
- [ ] Svara på GRIND 6.
