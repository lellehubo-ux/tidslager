# Tidslager – överlämning för bygget

Spec-paket v1.0, 2026-11-15. Innehåll: `CLAUDE.md`, `docs/SPEC.md`, `docs/types.ts`, `docs/BYGGSEKVENS.md` och den här filen.

## Rekommenderat upplägg

**Claude Code i terminalen på din dator**, alternativt Code-fliken i Claude-appen för Windows, som kör samma motor. Det finns tre skäl. Datafilen och hämtskripten ligger på din dator. Stockholmskällan nås inte från molnmiljön. Du kan dessutom prova appen på telefonen över ditt eget wifi.

**Ingen ständig orkestrerare.** En agent som styr en svärm kostar mycket tokens och ger sämre spårbarhet. Specen är orkestreringen: en session per byggsteg, i ordningen i BYGGSEKVENS.md, med grindar där du bestämmer. Subagenter används bara på tre ställen: kurering av 30 berättelser (steg 4), tillgänglighetsgranskning (GRIND 3) och integritetsgranskning (GRIND 5).

## Så hålls tokenförbrukningen nere

- **Sonnet som standard,** Opus bara i steg 0, vid granskningarna och vid georefereringen. Byt med `/model`.
- **En session per steg.** Kör `/clear` mellan stegen. CLAUDE.md är kort med flit, och varje steg säger vilka avsnitt som ska läsas.
- **Planläge först** (Shift+Tab två gånger). Claude visar planen för steget, du säger ja, sedan bygger den. Det är billigare än att rätta i efterhand.
- **Rådatan läses aldrig direkt.** Byggskriptet gör små kataloger, och appen och Claude läser dem.
- **Appen gör inga AI-anrop.** Den kostar alltså inget i drift.

## Kom igång i PowerShell (cirka 20 minuter)

1. Installera det som saknas. Hoppa över det du redan har:
   ```powershell
   winget install OpenJS.NodeJS.LTS
   winget install Git.Git
   npm install -g @anthropic-ai/claude-code
   ```
2. Skapa ett **privat** repo på GitHub som heter `tidslager` under lellehubo, med en README så att det inte är tomt. Privat, eftersom produkten kan bli säljbar och profiler kan innehålla personliga uppgifter.
3. Klona och lägg in spec och data:
   ```powershell
   cd $HOME
   git clone https://github.com/lellehubo/tidslager.git
   cd tidslager
   mkdir docs, data\raw, private
   # Kopiera CLAUDE.md till tidslager\ och docs-filerna till tidslager\docs\
   Copy-Item "C:\Users\lennart.hultman.boye\STOCKHOLMSKÄLLAN\data\poster.jsonl" data\raw\
   ```
4. Starta Claude Code i mappen:
   ```powershell
   claude
   ```
5. Skriv `/model opus` och sedan den här första prompten:
   > Läs CLAUDE.md och docs/BYGGSEKVENS.md. Kör steg 0 i planläge och stanna vid GRIND 1.

Därefter, ett steg i taget:
> /clear, /model sonnet, och sedan: Läs CLAUDE.md och steg N i docs/BYGGSEKVENS.md. Kör steget i planläge och stanna vid nästa GRIND.

## Det jag behöver från dig under vägen

| När | Vad | Varför |
| --- | --- | --- |
| Vecka 47 | Nätverkstestet av Jämför kartor (HAR-fil) | Avgör georefereringen i steg 9 och hjälper Platsmaskinen |
| GRIND 2 | Hosting: Cloudflare Pages eller GitHub Pro | Privat repo kräver något av dem |
| Före vecka 50 | Släktprogram och en GEDCOM-export eller provrapport | Steg 6 |
| Före vecka 50 | 10–20 viktiga släktingar och ungefärliga år på hans gator | Steg 6 |
| Steg 4 | Godkänna 30 berättelser | Inget visas utan ditt godkännande |

## Integritet, kort

Släktdata, hans gator och minnen ligger bara i `private/` på din dator och importeras på hans enhet. De committas aldrig. Levande personer filtreras bort innan släktfilen ens skapas.

## Spårbarhet

Spec-paket v1.0, 2026-11-15, i projektfilerna under `tidslager-spec/`. Planeringsdokumentet: https://claude.ai/artifact/MiqPJr8DBf7VrdhthPr227. Repo: `lellehubo/tidslager` (privat, skapas av dig i steg 2 ovan).
