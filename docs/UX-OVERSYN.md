# UX-översyn – Tidslager (profil standard)

Datum 2026-12-24. Oberoende granskning av design och UX mot målet "en betald app som många stockholmare skulle vilja ha: snygg, lyxig, premium, enkel och intuitiv". Bara profilen `standard`. `enkel` (tagg enkel-v1.0) är fryst och bedöms inte. Ingen källkod har ändrats.

Underlag: `src/theme/tokens.json`, `src/index.css` (hela stilen, 765 rader), `src/i18n/sv.json`, `profiles/standard.json`, `App.tsx`, `Home.tsx`, `DagensCard.tsx`, `ModeScreen.tsx`, `src/nav/`, `CatalogImage.tsx`, `ItemFacts.tsx`, `LoadState.tsx` och skärmarna under `src/screens/`. Appen kördes i utvecklingsservern och fotograferades i headless Chrome som telefon (390 × 844, position Gamla stan) och desktop (1440 × 900), ljust och mörkt: start, alla fyra lägen, Kartboken (lista och karta 1855), Kartan under fötterna med nål, Tona 1855/1909, Promenader (Gamla stan 1909), Kartdetektiven, Försvunnet, På väg förbi, Bilder härifrån, Tidslinjen och Kartmakarna. Inga konsolfel.

## Helhetsomdöme

Grunden är solid och ärlig: varm pappersfärg, Jost, bra kontrast, tydliga texter, inga konsolfel, mörkt läge som fungerar, och funktioner som ingen annan Stockholmsapp har (nål på 1855 års karta, tona 1855–1909, promenad på 1909 års karta). Men uttrycket är i dag en tillgänglig prototyp, inte en premiumapp. Allt är byggt med samma tre byggstenar (ram med 2 px accentkant, vit ruta med tunn linje, brödtext), och `standard` ärver nästan allt från `enkel`: stor inramad Tillbaka-knapp, textknappar för zoom, samma täthet. Avståndet till premium bedöms som stort i ytan men litet i substansen; ungefär två till tre fokuserade byggsteg.

De tre största glappen:
1. **Kartorna får inte vara hjältar.** De ligger i en ruta med marginal, under en rad zoomknappar och en hög sidhuvud. På kartvyn i telefonen syns bara 60 % av skärmen som karta, på desktop är kartan 470 px bred på en 1440 px skärm. Det finns ingen helskärm.
2. **Ingen varumärkeskänsla eller hierarki.** Startskärmen är "Tidslager" i 24 px och ett kort i ett kort. Inga ikoner, ingen typografisk skala, ingen rörelse, inga skuggor eller material. Alla knappar ser likadana ut, så ögat vet inte vad som är viktigast.
3. **Navigationen dubblar sig och kostar tryck.** Flikarna i nederkanten och "Utforska"-listan visar samma fyra lägen; varje läge öppnar en tom lista med fyra textrader innan man får värde. Sidhuvudet (Tillbaka på egen rad plus rubrik) tar cirka 120 px på varje skärm.

## Prioriterade förslag

Gemensamt för allt som rör delad kod: `enkel` ska inte märka något. Den enda brytaren är profilobjektet (hård regel 5). Förslag: ge profilen ett nytt fält, t.ex. `"look": "premium"` i `profiles/standard.json` (`enkel` saknar det eller har `"look": "plain"`), lägg det i `types.ts` och `assertProfile`, och låt `applyTheme.ts` skriva `data-look` på `<html>` samt läsa en egen tokengrupp. All ny stil skrivs då som `[data-look='premium'] .x { ... }` eller i en egen fil `src/theme/premium.css` som bara verkar under den selektorn. Komponenter som behöver ändra struktur (t.ex. ikonknappar i stället för textknappar) läser en kapabilitet, t.ex. `profile.features.compactChrome` eller `profile.features.fullscreenMap`, aldrig `profile.id`. Efter varje ändring: bygg `--mode enkel` och jämför skärmdumpar mot enkel-v1.0 så att inget pixelfel smiter in.

### Måste för premiumkänsla

1. **Kartvy i helskärm (immersive).**
   Varför: kartan är produkten. I dag känns den som en bilaga till en textsida.
   Ändring: i `CatalogImage.tsx` (zoombart läge) och `PinnedMap`/`OverlayMap` lägg en knapp "Helskärm" som öppnar kartan kant till kant (`position: fixed; inset: 0`, mörk bakgrund `#14110e`), med flytande glaskontroller och en tunn källrad längst ned (titel, år, upphov, institution, länk). Stäng med "Stäng" och Tillbaka. Fullscreen API där det finns, annars fast lager. Styrs av `profile.features.fullscreenMap`.
   Insats: M. Delad kod: ja (kapabilitet, av i enkel).

2. **Kartan direkt under rubriken, kant till kant, zoomknappar som ikoner över kartan.**
   Varför: tre stora textknappar i två rader ovanför kartan trycker ned bilden och ser ut som ett formulär.
   Ändring: i `standard` visas zoomknapparna som runda 44 px ikonknappar (+, −, ↺) med `aria-label` från `sv.json`, placerade i kartans nedre högra hörn på en halvgenomskinlig yta. `.zoom-frame` får `margin-inline: -1rem; border-radius: 0` i telefon. Tipset "nypa med två fingrar" visas en gång (sessionStorage) och försvinner. Gäller `CatalogImage.tsx`, `FotterMap.tsx`, `TonaView.tsx`, `WalkView.tsx`. Kapabilitet `profile.features.iconZoomControls`.
   Insats: M. Delad kod: ja.

3. **Kompakt sidhuvud.**
   Varför: 120 px av 844 går till Tillbaka plus rubrik på varje skärm; i premiumappar är detta 56 px.
   Ändring: under `[data-look='premium']` blir `.app-header` en rad (`flex-direction: row; align-items: center; min-height: 56px`), Tillbaka blir en ikonknapp "‹" med synlig etikett "Tillbaka" i liten text eller bara pil med `aria-label`, ingen ram. Lätt bakgrundsoskärpa vid scroll (`backdrop-filter: blur(12px)`, bakgrund `color-mix(in srgb, var(--color-paper) 80%, transparent)`). Fil: `index.css`, `BackButton.tsx` (läser `profile.features.compactChrome`).
   Insats: S. Delad kod: ja.

4. **Ny startskärm: Dagens tidsresa som omslag.**
   Varför: första intrycket avgör om appen känns värd pengarna. Nu är det ett kort i ett kort och en lista som upprepar flikarna.
   Ändring: `DagensCard` i premiumläge visar bilden kant till kant (ca 62 dvh), med en mjuk gradient nedtill och rubrik plus år ovanpå bilden i vitt, "Dagens tidsresa · 24 december" som överrubrik i versaler med spärrning. Texten och källraden ligger under bilden på papper. Ta bort ramen runt kortet. Ersätt "Utforska"-listan med fyra stora lägeskort med bild (en vald karta eller bild per läge ur katalogen, med kort förklaring ur `sv.json`, t.ex. "Här – historien där du står"). Ordmärket "Tidslager" sätts i Jost 600 med spärrning 0.02em och en liten tidslinjesymbol. Filer: `Home.tsx`, `DagensCard.tsx`, `sv.json`, nya klasser i `premium.css`. `Home` väljer redan väg efter `profile.navigation`, så enkel påverkas inte.
   Insats: M. Delad kod: delvis (`DagensCard` delas; ny variant styrs av kapabilitet).

5. **Lägesskärmarna ska visa innehåll, inte en lista med fyra ord.**
   Varför: "Här" → fyra vita rader utan förklaring. Användaren vet inte vad "På väg förbi" eller "Kartan under fötterna" gör.
   Ändring: `ModeScreen.tsx` visar i premiumläge kort med bild, namn och en rad förklaring per gren (`branch.<id>.lead` i `sv.json`). I läget Här kan första kortet vara en direktknapp "Visa var jag är på en gammal karta" som går rakt till senaste inpassade kartan. Mål: värde inom 2 tryck från start.
   Insats: M. Delad kod: ja. `enkel` når `ModeScreen` via knappen Mitt Stockholm, så kortvarianten måste styras av en kapabilitet (t.ex. `profile.features.richModeCards`) och enkel behålla dagens lista.

6. **Nederkant med ikoner och en rad text.**
   Varför: "Mitt Stockholm" bryts på två rader, flikarna saknar ikoner och ser ut som länkar. En premiumapp har en tydlig, lugn flikrad.
   Ändring: `BottomTabs.tsx` får en enkel linjeikon (inline SVG, 24 px, 1.5 px streck) per läge: Här = kompassnål, Då och nu = två överlappande ark, Arkivet = uppslagen bok, Mitt Stockholm = hjärta eller hus. Etikett 12–13 px under. Kortare etikett "Mitt" går inte, så låt texten vara `0.75rem` och `white-space: nowrap`. Aktiv flik: accentfärg på ikon och text, ingen inre linje. Bara standard använder `BottomTabs`, så ändringen är fri.
   Insats: S. Delad kod: nej.

7. **Typografisk skala och tydlig hierarki.**
   Varför: h1 24 px, h2 20 px, brödtext 18 px; skillnaden är för liten. Årtalen i Kartboken (24 px) är lika stora som sidrubriken.
   Ändring: lägg en skala i `tokens.json` under nyckeln `type` (se "Visuell riktning") och använd den under `[data-look='premium']`. Årtal i listor och på kartvyn i stor, tunn stil (Jost 300, 2rem, `font-variant-numeric: tabular-nums lining-nums`). Överrubriker i versaler 0.75rem, spärrning 0.12em. Brödtext 17 px, radhöjd 1.55, max 62 tecken bred.
   Insats: S. Delad kod: nej om allt ligger under `data-look`.

8. **Tre knappnivåer i stället för en.**
   Varför: Spara, Öppna originalet, Zooma, filter, svarsalternativ i Kartdetektiven och Tillbaka har alla samma 2 px accentram. Inget sticker ut, och ytan känns som ett formulär.
   Ändring: primär (fylld accent, t.ex. "Visa var jag är", "Spara"), sekundär (tonad yta `color-mix(accent 10%, surface)`, ingen ram), tertiär (textlänk med pil). Filterchips i Kartboken blir rundade piller (`border-radius: 999px`), 36–40 px höga med 44 px träffyta via padding, horisontellt rullbara på en rad. Fil: `index.css` under `data-look`.
   Insats: S. Delad kod: nej (bara CSS under selektor).

9. **Källfakta som snygg, läsbar faktaruta.**
   Varför: på kartvyn är källraden ett textblock med `<br>` där "Källhänvisning" och "Rättigheter" blir 15 rader grå text. Det känns som en databasutskrift.
   Ändring: `ItemFacts.tsx` i premiumläge renderar en definitionslista (`<dl>`) i två kolumner: Upphov, Institution, Licens, Objekt-ID, Post. Långa fält (Källhänvisning, Rättigheter, långt objekt-ID) ligger i en `<details>` "Mer om källan och rättigheter". Länken till posten blir en tydlig sekundärknapp "Stockholmskällan ↗". Alla fält finns kvar och syns utan inloggning (hård regel 1); bara presentationen ändras.
   Insats: M. Delad kod: ja (styr med kapabilitet, enkel behåller nuvarande).

10. **Desktop: två kolumner på riktigt.**
    Varför: på 1440 px står kartan 470 px bred till vänster och resten är tomt; flikraden ligger nederst som på telefon.
    Ändring: från 64rem bredd: kartvyer i rutnät `grid-template-columns: minmax(0, 1fr) 24rem`, kartan fyller vänster kolumn i full höjd (`height: calc(100dvh - 56px)`) och fakta rullar i höger. Navigationen flyttas till en vänsterspalt eller till sidhuvudet (flikarna som textlänkar uppe till höger). `.shell` max 80rem. Kartboken som rutnät med kort (3–4 kolumner) där bilden dominerar.
    Insats: M. Delad kod: nej om under `data-look` och `profile.navigation === 'bottom-tabs'` (som redan är en kapabilitet).

### Bör

11. **Kartboken som galleri.** Listraderna (96 px miniatyr, text bredvid) blir kort med bilden överst i 4:3, årtal stort över titeln, upphov tunt. Två kolumner på telefon från 380 px är möjligt men en kolumn med större bild är lugnare. Filtren i en rad som rullar i sidled, med antalet "476 kartor" till höger. `MapRow.tsx` (kapabilitet, `MapRow` delas med enkel) och `Kartboken.tsx`. M, delad.

12. **Laddning med skelett och mjuk övergång.** I dag står "Hämtar" som text. Visa en skelettyta i bildens proportion med en svag shimmer, och tona in bilden (`opacity` 0 → 1, 240 ms). När zoombilden ersätter miniatyren: korstona i stället för hårt byte. `LoadState.tsx` och `CatalogImage.tsx` (kapabilitet). S–M, delad.

13. **Rörelse och tryckåterkoppling.** Inga övergångar alls i dag. Lägg till `:active { transform: scale(0.98) }` på kort och knappar, 160–240 ms `cubic-bezier(.2,.8,.2,1)`, en kort uppglidning när en skärm öppnas och `prefers-reduced-motion: reduce` som stänger av allt. Bara under `data-look`. S, nej.

14. **Material: djup i stället för linjer.** Byt tunna 1 px linjer på kort mot en mycket mjuk skugga (`0 1px 2px rgb(42 36 32 / .06), 0 8px 24px rgb(42 36 32 / .06)`) och större radie (12–16 px). Bilderna får 1 px inre kant `rgb(0 0 0 / .06)` så ljusa kartor inte flyter ut i papperet. Valfri svag pappersstruktur (SVG-brus 2–3 % opacitet) på bakgrunden. S, nej.

15. **Kartan under fötterna: kartan först.** Ordningen är i dag rubrik, knapp, förklaring, tre zoomknappar, sedan kartan (nålen syns långt ned). Lägg kartan överst, centrerad på nålen när positionen kommer (react-zoom-pan-pinch `setTransform`), och en flytande primärknapp "Visa var jag är" längst ned på kartan, nåbar med tummen. Noggrannhetstexten som liten etikett på kartan. Nålen: accentfärgad kärna med vit kant och en lugn pulserande ring (av vid reducerad rörelse). `FotterMap.tsx`. M, nej (bara standard).

16. **Tona: reglaget som huvudkontroll längst ned.** Årtalsknapparna 1855/1909 och reglaget ligger ovanför zoomknapparna överst. Flytta en stor, tumvänlig reglerpanel till kartans nederkant (fast), med årtalen i stor stil i ändarna och ett handtag på 28 px. Visa nuvarande blandning som "1855 ▸ 1909". `TonaView.tsx`. S–M, nej.

17. **Promenader: stoppen som kort i sidled.** Under kartan blir stoppen en horisontell kortrad (bild, nummer, namn); tryck på ett kort centrerar kartan på stoppet, tryck på en siffra på kartan rullar till kortet. Längd och antal stopp som små nyckeltal överst ("1 km · 7 stopp"). `WalkView.tsx`. M, nej.

18. **Kartdetektiven som spel.** Bra grund. Ge den en poängrad ("3 av 4 rätt"), stora svarsknappar i full bredd, en kort färgåterkoppling (rätt: grönaktig ton, fel: accent) plus text, och "Nästa karta" som primärknapp. Använd egen grön token `success`. `Kartdetektiven.tsx`. S, nej.

19. **Ute i solljus.** Ljust tema har bra kontrast (accent mot papper cirka 7:1), men ljusgrå metatext (`inkMuted` 15 px) blir svag i sol. Höj metatext till 16 px i telefon, och överväg `inkMuted: #4d433a`. Låt knappytor vara fyllda i stället för bara kantade, det syns bättre i sol. S, nej (under `data-look`; `enkel` har egna värden via profilens tokens om de delas, se punkt 25).

20. **Tomma tillstånd med karaktär.** "Det finns inga godkända promenader ännu" och "Här visas egna gator när de har lagts in" är rena texter. Ge dem en liten illustration (en kartbit ur katalogen, svagt tonad) och en väg vidare ("Utforska Kartboken"). Felrutor (`.image-error`) har röd kant runt hela texten och känns larmiga; använd en lugn yta med ikon och en primär "Försök igen". S, delad (`LoadState`), styr med `data-look`.

21. **Copy: kortare och mer lockande på ytan.** Introtexterna är korrekta men långa och tekniska ("Positionen räknas fram i den här enheten och skickas aldrig någonstans"). Behåll integritetsmeningen, men led med löftet: "Se var du står – på kartan från 1855." Lägg teknik och integritet i en liten rad under. Lägg till en rad per gren (se punkt 5). Inget av detta rör källtexter. `sv.json`. S, nej.

### Kan vänta

22. **Introduktion vid första start.** Tre bilder (helskärm, karta från 1625, nål på 1855, tona) med en mening var och "Börja". Visas en gång (localStorage). Lägg in platsfrågan först när användaren trycker "Visa var jag är", aldrig vid start. M, nej.

23. **Appikon, startbild och manifest.** Kontrollera att PWA-ikonen och `theme_color` följer den nya paletten, lägg en maskerbar ikon och en splash i papper med ordmärket. Detta är det första en betalande användare ser på hemskärmen. S, nej (manifestet byggs per profil).

24. **Delning.** "Dela" på karta och bild (Web Share API) med titel, år och länk till posten. Ökar spridning. S, nej.

25. **Tokenstruktur för flera utseenden.** Flytta dagens `light`/`dark` till `looks.plain` och lägg `looks.premium` bredvid, så att `enkel` garanterat läser oförändrade värden. `applyTheme.ts` väljer grupp efter `profile.look`. Testa med befintliga `contrast.test.ts` för båda grupperna. S, ja (ren omflyttning, enkel får identiska värden).

## Visuell riktning

"Arkivets papper, kvällens ljus." Behåll den varma papper-och-bläck-grunden men gör den mer exklusiv: djupare bläck, ett ädlare rött och en guldton för detaljer, och ett mörkt läge som känns som ett kartbord i lampljus. Kartorna står mot lugna ytor utan ramar; gränssnittet viker undan.

Förslag på tokens (`tokens.json`, ny grupp `looks.premium`, samma nycklar som i dag plus några nya):

- Ljust: `paper #f4efe6`, `surface #fbf8f2`, `surfaceRaised #ffffff`, `ink #1f1a16`, `inkMuted #5b5047`, `line #e2d8c6`, `accent #8c2f1b` (oxblod), `accentSoft #f1e2da`, `gold #a8823a` (bara för detaljer: aktiv indikator, numrering, avdelare), `onAccent #fffaf3`, `focus #1f4e79`, `error #9c2a1a`, `success #3d6b4a`.
- Mörkt: `paper #141210`, `surface #1d1a17`, `surfaceRaised #262220`, `ink #efe7da`, `inkMuted #b7ab98`, `line #342e28`, `accent #e39a72`, `accentSoft #3a2a22`, `gold #d1ad62`, `onAccent #141210`, `focus #8fbfe8`, `error #f29a89`, `success #8cc39a`. Helskärmskartan använder alltid `#14110e` som bakgrund.
- Typskala (`type`, rem vid bas 17 px): `display 2.25` (Jost 300, spärrning −0.01em, för årtal och omslagsrubrik), `title 1.5` (500), `heading 1.125` (500), `body 1` (400, radhöjd 1.55), `meta 0.875` (400, `inkMuted`), `overline 0.75` (600, versaler, spärrning 0.12em). Siffror alltid `tabular-nums`. `fontSizeBase` för premium: `17px`.
- Ytor: `radius 14px` för kort, `radiusSmall 8px` för knappar, `radiusPill 999px` för chips. Skugga `shadow1: 0 1px 2px rgb(31 26 22 / .06), 0 8px 24px rgb(31 26 22 / .06)`; i mörkt läge ingen skugga utan `surfaceRaised` plus 1 px `line`. Glasyta för kontroller på kartan: `color-mix(in srgb, var(--color-surface) 72%, transparent)` med `backdrop-filter: blur(14px)`.
- Rytm: 4-punktsskala `space: 4, 8, 12, 16, 24, 32, 48` px; sidmarginal 20 px på telefon, 32 px på desktop.
- Rörelse: `durationFast 160ms`, `durationBase 240ms`, `easing cubic-bezier(.2,.8,.2,1)`; korstoning av bilder 320 ms; allt av vid `prefers-reduced-motion`.
- Touch: 44 px kvar som minsta träffyta i standard (visuellt kan en knapp vara mindre om padding ger träffytan).

## Regler som en omdesign måste behålla

- **Fakta bara ur källor (hård regel 1).** Varje karta och bild visar upphov, institution, licens, objekt-ID och länk till posten hos Stockholmskällan, och `tid` ordagrant. Det får flyttas in i en snyggare faktaruta eller en utfällbar del, men upphov, institution och länk ska synas utan att man fäller ut något. Helskärmsläget behöver en egen källrad.
- **Inga påhittade texter.** Nya förklaringsrader per gren och introduktion är appens egna UI-texter (i `sv.json`), aldrig påståenden om historien. Omslagstexten på startskärmen kommer från `content/dagens/` som Lelle har godkänt. Försvunnet och Promenader behåller kravet att texten bara bygger på postens fält.
- **Licensen följer posten (hård regel 2)** och visas oförändrad.
- **Stockholmskällans markeringar** visas med texten "Stockholmskällans markering, ungefär här", aldrig som exakta lägen.
- **OpenStreetMap-attribution** ska synas i Bilder härifrån och Kartan under fötterna, även i ett kompaktare utseende.
- **`huvudfil` laddas aldrig i `<img>`**, inte heller i helskärm; zoombilden är det största som visas.
- **Källtexter visas oförändrade**, även när typografin ändras (inga typografiska "förbättringar" av citattecken eller tankstreck i källtext). Appens egna strängar använder "–", aldrig långt tankstreck.
- **Privata data** (släkt, egna platser) får aldrig hamna i bilder för lägeskort, demo eller introduktion.
- **`enkel` orörd.** Allt ovan går via profilens kapabiliteter och `data-look`; ingen `if (profile === 'enkel')`.
