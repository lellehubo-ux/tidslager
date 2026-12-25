# tidslager
Tidslager – historiska lager över Stockholm (PWA).

## Deploy
Byggena läggs ut på GitHub Pages i två publika repon: `tidslager-app` (standard) och `tidslager-enkel` (enkel). Källkoden ligger i det här repot.

```powershell
.\scripts\deploy.ps1            # båda byggena
.\scripts\deploy.ps1 -Only enkel
```

Skriptet stoppar om arbetsträdet har osparade ändringar, kör testerna, bygger, klonar deploy-repot och pushar en vanlig commit (aldrig force) med källcommitten i meddelandet. Sajten är uppe cirka en minut efter pushen.

**enkel är fryst på taggen `enkel-v1.0`.** Lägg ut bara standard från main (`.\scripts\deploy.ps1 -Only standard`). enkel läggs inte ut på nytt från main utan Lelles ok, eftersom main har ändringar som når enkels bygge (ikonposter i manifestet, fältet `made` i datafilerna). Se BESLUT.md 2026-12-25.

## A3-tryck
```powershell
npm run a3 -- <kart-id>          # print/a3-<id>.pdf ur huvudfilen
npm run a3 -- <kart-id> --zoom   # ur zoombilden i stället
```

Skriptet skriver källa och ungefärlig dpi och varnar under 150 dpi.

## Kartpunkter och kontrollpunkter (steg 9)
```powershell
npm run fetch:mappins             # data/kartpunkter.json, 1 anrop/s, cirka 7 min, kan avbrytas och återupptas
npm run build:data                # lägger punkterna som pins i public/data
```

`data/kartpunkter.json` är gitignorerad. Saknas den när `build:data` körs försvinner `pins` ur katalogen, så kör `fetch:mappins` först på en ny dator.

Kontrollpunkter för georefererade kartor ligger i `public/data/georef/<id>.json`. Verktyget `#/georef/<id>` finns bara på utvecklingsservern (`npm run dev`): tryck på kartan för att flytta en punkt och kopiera JSON till filen.
