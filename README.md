# tidslager
Tidslager – historiska lager över Stockholm (PWA).

## Deploy
Byggena läggs ut på GitHub Pages i två publika repon: `tidslager-app` (standard) och `tidslager-enkel` (enkel). Källkoden ligger i det här repot.

```powershell
.\scripts\deploy.ps1            # båda byggena
.\scripts\deploy.ps1 -Only enkel
```

Skriptet kör testerna, bygger, klonar deploy-repot och pushar en vanlig commit (aldrig force). Sajten är uppe cirka en minut efter pushen.
