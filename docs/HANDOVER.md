# Handover – Tidslager

Uppdaterad 2026-11-30 (skriven ursprungligen 2026-11-29 inför kontobyte till lellehubo@gmail.com). Inga privata data i filen.

## Läge

Steg 1, 1b, 2 och 3 (Arkivet: Kartboken, Kartmakarna) är klara och utlagda. GRIND 3 och GRIND 4 (Fable-granskningar) är genomförda och åtgärdade. Steg 4 (30 utkast till Dagens tidsresa) är byggt; väntar på att Lelle godkänner i `npm run kurera`.

- Senaste commits på `main`: `8b26f7b` (GRIND 4-fixar), `218f252` (Fables utlåtande loggat), `deb774b`, `d00e6b8` (Kartboken och Kartmakarna).
- 119 tester gröna, typkontrollen ren.

### Kvar från GRIND 4 (rör inte utan Lelles besked)
- Ej provat på riktig enhet: nyp-zoom, trackpad, Tillbaka-position, cachestatus (`zoom` 200, `bilder` 0). Ska provas före 2026-12-20.
- De 14 kartmakartexterna i `content/kartmakare/` är `approved: false`.
- Institutioner med olika stavning är inte sammanslagna (hör till kureringen).
- Fables "kan vänta": 9 (utkast i produktionsbundlen, hör till steg 4), 11, 13, 14, 15.
- Båda byggena är utlagda med `scripts/deploy.ps1`:
  - standard: https://lellehubo-ux.github.io/tidslager-app/
  - enkel ("Kartor"): https://lellehubo-ux.github.io/tidslager-enkel/
  - zoombilder: https://lellehubo-ux.github.io/tidslager-zoom/

## Repon och konto

Källa `lellehubo-ux/tidslager` (publik), deploy-repon `tidslager-app`, `tidslager-enkel`, `tidslager-zoom` (alla publika, GitHub Pages). `gh` var inloggad som `lellehubo`, collaborator utan admin. **Efter kontobyte:** kör `gh auth status`, kontrollera att kontot har skrivrätt till de fyra repona och att `git config user.name/user.email` stämmer. Deploy-skriptet och pushar behöver det. Valvet i `~/.claude/secrets` påverkas inte av Claude-kontot.

## Gör härnäst

1. **Lelle godkänner berättelserna:** `npm run kurera`, öppna http://127.0.0.1:4310. Därefter steg 5. Fable-kontroll av steg 4–5 sker efter steg 5.
2. **Lelle testar på riktiga enheter** (kan inte göras av Claude):
   - Installera `enkel` på Chromebook, ladda om med Ctrl+Shift+R först (service worker).
   - DevTools, Application, Cache Storage: `zoom` ska ha status 200, `bilder` status 0. Logga resultatet i `docs/BESLUT.md`.
   - Telefon: `npm run dev -- --host`.
3. Kvarvarande Fable-punkter ("kan vänta"): se listan ovan, plus 12 (ikoner dubbelt i precache).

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

## Spårbarhet

- Byggt: Kartboken (lista, områdesfilter, kartvy med zoombild och nyp-zoom), Kartmakarna (normalisering, 14 personsidor, Kartverk och kontor, utkasttexter) · Var: lellehubo-ux/tidslager/main/d00e6b8 (fixar `deb774b`, GRIND 4 `8b26f7b`) · Version: 2026-11-30 · Nästa: steg 4
- Byggt: Dagens tidsresa, 27 nya utkast (30 totalt), kandidatfilter, faktakontroll (`npm run kurera:kontroll`) och kureringssida (`npm run kurera`) · Var: lellehubo-ux/tidslager/main (commit efter `b04b4e6`) · Version: 2026-11-30 · Nästa: Lelle godkänner, sedan steg 5
