# Handover – Tidslager

Uppdaterad 2026-12-14 (skriven ursprungligen 2026-11-29 inför kontobyte till lellehubo@gmail.com). Inga privata data i filen.

## Läge

Steg 1–6 är byggda och GRIND 5 är passerad (Fable: godkänd med ändringar, alla åtgärder gjorda, BESLUT 2026-12-14). Steg 1–3 är utlagda; steg 4–6 är **inte** utlagda än.

- Tester gröna, typkontrollen ren, `kurera:kontroll` 0 problem.
- Steg 6: dold importsida `/#/import`, Mina gator, Släkten. Koden för importen ligger i `src/personal/` (inte `src/private/`: `.gitignore`-regeln `private/` matchar på alla nivåer). Mallar i `scripts/mallar/`, `npm run slakt` gör `private/slakt.json` och `private/mina-platser.json`. Ingen GEDCOM-fil finns än.
- **Lelle tar bort den gamla kopian** `src/private/` (gitignorerad, behörighetsregeln stoppar Claude): `Remove-Item -Recurse -Force .\src\private` i repots rot.
- Dagens tidsresa: 29 godkända, 1 utkast (järnvägstunneln, omskriven, väntar på Lelle).
- Kartmakartexterna: alla 14 ligger i `content/kartmakare-utkast/` och väntar på Lelle i `npm run kurera`, fliken Kartmakare. De följer inte med i produktionsbygget förrän de är godkända.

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

1. **Lelle kurerar:** `npm run kurera`, http://127.0.0.1:4310: järnvägstunneln under Dagens tidsresa och de 14 texterna under Kartmakare. Före 2026-12-20.
2. **Lelle fyller mallarna:** `npm run slakt` (första gången skapas `private/slakt-mall.json` och `private/mina-platser-mall.json`), fyll i, ta bort exemplen, kör `npm run slakt` igen. Bilagor i `private/bilagor/`. GEDCOM-skriptet bara om en GEDCOM-fil finns senast 2026-12-16.
3. **Steg 7:** deploy (`scripts/deploy.ps1`), import på mottagarens Chromebook enligt BYGGSEKVENS steg 7 (USB-minne, installera som ikon före importen), A3-fil, GRIND 6.
4. **Lelle testar på riktiga enheter** (steg 7) (kan inte göras av Claude):
   - Installera `enkel` på Chromebook, ladda om med Ctrl+Shift+R först (service worker).
   - DevTools, Application, Cache Storage: `zoom` ska ha status 200, `bilder` status 0. Logga resultatet i `docs/BESLUT.md`.
   - Telefon: `npm run dev -- --host`.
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
