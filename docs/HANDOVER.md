# Handover – Tidslager

Skriven 2026-11-29 inför kontobyte till lellehubo@gmail.com. Inga privata data i filen.

## Läge

Steg 1 (datalagret), 1b (zoombilder) och 2 (appskal och designsystem) är klara. GRIND 3 (Fable-granskning av `enkel`) är genomförd och Fables punkter 1–9 och 16 är åtgärdade. Steg 3 (Arkivet: Kartboken, Kartmakarna) är inte påbörjat.

- Senaste commits på `main`: `3b6f9d0` (README-sökvägar), `18fd8ef` (GRIND 3-fixar), `6ccb56c` (Fables utlåtande loggat), `486527e` (tre Dagens-berättelser godkända).
- 103 tester gröna, typkontrollen ren.
- Båda byggena är utlagda med `scripts/deploy.ps1`:
  - standard: https://lellehubo-ux.github.io/tidslager-app/
  - enkel ("Kartor"): https://lellehubo-ux.github.io/tidslager-enkel/
  - zoombilder: https://lellehubo-ux.github.io/tidslager-zoom/

## Repon och konto

Källa `lellehubo-ux/tidslager` (publik), deploy-repon `tidslager-app`, `tidslager-enkel`, `tidslager-zoom` (alla publika, GitHub Pages). `gh` var inloggad som `lellehubo`, collaborator utan admin. **Efter kontobyte:** kör `gh auth status`, kontrollera att kontot har skrivrätt till de fyra repona och att `git config user.name/user.email` stämmer. Deploy-skriptet och pushar behöver det. Valvet i `~/.claude/secrets` påverkas inte av Claude-kontot.

## Gör härnäst

1. **Lelle testar på riktiga enheter** (kan inte göras av Claude):
   - Installera `enkel` på Chromebook, ladda om med Ctrl+Shift+R först (service worker).
   - Kontrollera att Tillbaka från Kartboken, Platser och Kartmakarna går direkt till startsidan.
   - DevTools, Application, Cache Storage: `zoom` ska ha status 200, `bilder` status 0. Logga resultatet i `docs/BESLUT.md` (Fable punkt 4).
   - Telefon: `npm run dev -- --host` (dev-servern är stoppad; den dödades tidigare av lågt minne).
2. När testet är OK: starta **steg 3** i en ny session. Inga fler GRIND:ar förrän steg 4.
3. Kvarvarande Fable-punkter ("kan vänta"): 10 (byt namn på `touchTarget`-nycklar till navigationsvärden), 11 (`#f6f1e7` hårdkodad på tre ställen), 12 (ikoner dubbelt i precache), 13 (begränsa `CATALOGUE_PATTERN` till samma origin i steg 3), 14 (mindre ordval), 15 (`assertProfile` validerar inte att `homeButtons` pekar på befintliga grenar).

## Datum

- 2026-12-04: beslut om släktforskningsmaterial.
- 2026-12-20: `enkel` fryses och ska vara klar som julklapp.

## Beslut och fällor att känna till

- **Bilder och CORS:** Stockholmskällans miniatyrer saknar CORS-header, så de laddas utan `crossOrigin` och cachas som opaka svar (status 0, cachen `bilder`, max 50 poster). Zoombilderna på `tidslager-zoom` har `Access-Control-Allow-Origin: *`, laddas med `crossOrigin="anonymous"` och cachas med status 200 (cachen `zoom`). Avvikelsen från steg 2-instruktionen är loggad i BESLUT.md.
- **Länkar i enkel:** externa länkar öppnas i samma flik (profilflaggan `features.externalLinksInNewTab`, standard true, enkel false).
- **Tillbaka:** `backPath` i `src/nav/routes.ts` läser `profile.homeButtons`, ingen profilgren i komponenterna (hård regel 5).
- **Deploy:** `.\scripts\deploy.ps1` (eller `-Only enkel`). Kör tester, bygger, klonar deploy-repot, vanlig commit och push. Aldrig force-push (blockeras). Pages kan inte slås på via API utan admin.
- **Steg 6:** importsidan ska visa `navigator.storage.persisted()` (noterat i BYGGSEKVENS).
- **Skalfällor:** skriv filer med Write/Edit, inte heredocs med backticks eller backslashes i bash (korrumperade BESLUT.md och regexar tidigare).

## Arbetssätt (påminnelse)

Läs CLAUDE.md först. Ett byggsteg per session. Vid varje GRIND: kör `fable-grindvakt` före frågan till Lelle, logga utlåtandet ordagrant överst i `docs/FABLE-GRANSKNING.md`. Commits på engelska, conventional commits, avslutas med Co-Authored-By-raden. UI-texter i `src/i18n/sv.json`, inget långt tankstreck.
