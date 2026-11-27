# Beslut

Svar vid varje GRIND, nyast överst.

## 2026-11-27 – Steg 1 (tekniska val, ingen GRIND ännu)
- Gatumatchning tillåter genitiv-s ("Valhallavägens allé"). Utan det blir kontrollsiffrorna 324 och 159 i stället för 326 och 160. Storabältgatan förblir egen gata, Bältgatan ger exakt posterna 26744 och 33237.
- Områdesmönstren är strikta Unicode-helord, men stammarna `klarabergs`, `cityomr`, `citykärn`, `cityomvandl`, `citysaner`, `hötorg`, `brunkeberg` och `adolf fredrik` får fortsätta med bokstäver (`\p{L}*`). Annars missas "Hötorget". Genitiv och sammansättningar av områdesnamnen ("Östermalms", "Södermalmstorg") räknas inte med. Antalet står i `public/data/rapport.txt` som fråga till GRIND 2.
- Råfilens `huvudfil` är delvis redan procentkodad. `safeUrl` avkodar före kodning så att inget dubbelkodas. Dubbelkodning gav fem falska 404 i första probe-körningen.
- Listfiler (`omraden/*`, `gator/*`) delas i sidor under 400 KB (`<namn>-2.json`, `pages` i första filen). Hårda gränsen 500 KB testas.
- Gator indexeras med minst 5 poster över alla typer. Gatufilerna innehåller bara poster med bild i typerna Karta, Foto, Bildkonst, Ritning.
- Kartmakare: personer och institutioner slås ihop på normaliserat namn ("Bentzer, Alfred" = "Alfred Bentzer (1856-1915)"). Upphov "Okänd" ingår inte. Institutioner med olika stavning ("Stockholms stadsbyggnadskontor" och "Stockholms stads byggnadskontor") slås inte ihop automatiskt, det hör till kureringen i steg 4.
- `public/data` blev 1 181 filer, ca 22 MB. Största filen 400 KB.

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
