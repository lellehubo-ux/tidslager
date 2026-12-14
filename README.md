# tidslager
Tidslager – historiska lager över Stockholm (PWA).

## Deploy
Byggena läggs ut på GitHub Pages i två publika repon: `tidslager-app` (standard) och `tidslager-enkel` (enkel). Källkoden ligger i det här repot.

```powershell
.\scripts\deploy.ps1            # båda byggena
.\scripts\deploy.ps1 -Only enkel
```

Skriptet stoppar om arbetsträdet har osparade ändringar, kör testerna, bygger, klonar deploy-repot och pushar en vanlig commit (aldrig force) med källcommitten i meddelandet. Sajten är uppe cirka en minut efter pushen.

## A3-tryck
```powershell
npm run a3 -- <kart-id>          # print/a3-<id>.pdf ur huvudfilen
npm run a3 -- <kart-id> --zoom   # ur zoombilden i stället
```

Skriptet skriver källa och ungefärlig dpi och varnar under 150 dpi.
