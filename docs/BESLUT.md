# Beslut

Svar vid varje GRIND, nyast överst.

## 2026-11-15 – GRIND 0 (spec-granskning av Fable)
- Alla Fables punkter införs (Måste 1–7, Bör 8–12, Kan vänta). Spec v1.1.
- Kartbilder: alternativ B. Alla 476 kartor får zoombild ca 3000 px, renderad lokalt (steg 1b), lagras utanför git och laddas upp till hostingen. `huvudfil` öppnas bara som original.
- Kontrollgatorna (Valhallavägen, Artillerigatan, Eriksbergsgatan, Kattgränd, Bältgatan) står kvar i BYGGSEKVENS som testfall. Exakta adresser och fler platser kommer senare och läggs enbart i `private/mina-platser.json`. `MyPlaces` fick fält för adress, kvarter och andra platser.
- Släkten: manuell lista om GEDCOM saknas 2026-12-04. Mängd och bilagor okända; formatet tål få till hundratals personer och bilagor (`Person.attachments`, `private/bilagor/`). Omfånget för jul bestäms 2026-12-04.
- Kartmakarna: personer får egna sidor, myndigheter och kontor samlas på sidan "Kartverk och kontor" (`MapMaker.kind`).

## 2026-11-15 – Före GRIND 0
- Repo: `lellehubo-ux/tidslager` (privat), inte `lellehubo/tidslager` som i spec v1.0.
- Fable granskar vid varje grind och föreslår förbättringar. Byggsessionen genomför dem efter Lelles ja. Ny GRIND 0: granskning av spec-paketet.
