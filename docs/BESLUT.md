# Beslut

Svar vid varje GRIND, nyast överst.

## 2026-12-25 – Källans egen text på bildsidan (tekniskt val, provisoriskt, väntar på Lelle)
- **Problem:** listfilerna (`omraden/`, `gator/`, `bilder/`) saknar `beskrivning` för att hållas små, så en öppnad bild i Bildarkivet, tidslinjen eller gatualbumet visade bara titel, år och upphov.
- **Gjort:** ett textlager `public/data/texter/<hink>.json`, nyckel = post-id, hink = `Math.floor(id / 500)`. Varje post: `d` = `beskrivning` ordagrant (bara trimmad), `p` = `plats_ovriga` följt av `plats_kvarter`, dubbletter borttagna. Bara Foto, Bildkonst och Ritning med bild och minst ett av fälten; kartor har redan `kartor/<id>.json`. Inga sökord.
- **Storlek:** 22 452 bilder med text, varav 6 247 med beskrivning. 73 filer, 4,2 MB totalt, största 214 kB (`65.json`). En hink hämtas först när en bild öppnas och cachas sedan av service workern som övriga katalogfiler.
- **Visning:** under titel och år visas "Ur Stockholmskällan" och beskrivningen i stycken, sedan "Plats: …". Samma i det enkla och det nya utseendet (`ItemView`, före faktarutan). Offline eller utan text visas vyn som förut.
- **Provisoriskt:** hinkstorleken och att platser visas som en rad kan ändras efter Lelles prov.
- Spårbarhet: byggt 2026-12-25 i `scripts/build-texter.mjs`, `scripts/lib/texts.mjs` (+ test), `src/texter/`, `src/components/SourceText.tsx` (+ test), `src/components/ItemLookup.tsx`, `src/index.css`, `src/i18n/sv.json`, `docs/types.ts`, `package.json` (`build:texter`, ingår i `build:data`), `public/data/texter/`.

## 2026-12-25 – Fråga: chatt med AI som söker och presenterar (Lelles beslut, standard)
- **Önskemål:** "Det måste finnas en mycket väl utvecklad chattfunktion ... förslag på frågor ... komplettera och berika genom websök, men det behövs ett tak på max 50 kr per månad. Använd enkla modeller, dra inte slutsatser och resonera inte så djupt utan sök, presentera."
- **Bryter den gamla regeln** "ingen server, inga AI-anrop i appen" (CLAUDE.md, Stack). Lelle beslutade 2026-12-25: en liten Node/Express-tjänst på Railway (`server/chat/`), upplåsning med en kod som anges en gång per enhet (ingen inloggning), modell Claude Haiku 4.5 (`claude-haiku-4-5-20251001`, styrs av `CHAT_MODEL`). Appen själv är fortfarande statisk; utan tjänst visar Fråga en lugn förklaring. Bara standard; enkel är orörd (ingen `chat`, ingen `chatEndpoint`).
- **Hård regel 1 (fakta bara ur källor):** modellen måste söka först och får bara använda sökresultaten. Katalogsökningen är deterministisk ordsökning i den publika katalogen (kartor, gator, områden, Bildarkivet) och returnerar bara postens egna fält. Varje mening om en post bär postens markering, som visas som en numrerad källa med upphov, institution, licens, länk till Stockholmskällan och "Öppna i appen". Markeringar för id:n som inte fanns i sökresultaten tas bort. Webbsvar visas för sig under "Från webben", med länkar som kommer från API:ts citeringar (modellen skriver inga adresser själv). Hittas inget säger svaret det. Skärmen säger alltid att svaren sammanställs av AI ur källorna som visas. Inget privat skickas: bara det man skriver och, för "Fråga om den här", postens id, titel och tid.
- **Tak och nödstopp:** hårt tak `CHAT_MONTHLY_CAP_SEK` (50 kr) per kalendermånad, omräknat med `CHAT_USD_TO_SEK`. Före varje fråga reserveras värsta fallet; ryms det inte nekas frågan vänligt. Efter svaret bokförs den faktiska kostnaden ur `usage` (input, cachad input, output, antal webbsökningar) i `budget.json` på Railway-volymen, plus en loggrad utan frågetext. Högst 40 frågor per kod och dygn. `CHAT_ENABLED=false` stänger av allt. Svar högst 700 tokens, högst 3 modellanrop och högst 2 webbsökningar per fråga, högst 2 omförsök med väntetid vid 429/5xx/överlast. Webbsökning är avslagen tills man slår på den, med en rad om att den kostar mer.
- **Uppskattad kostnad:** cirka 0,06–0,1 kr per fråga utan webb, cirka 0,3–0,5 kr med webb. 50 kr räcker till ungefär 500–800 frågor utan webb eller 100–170 med webb (priser och källa i `server/chat/src/pricing.js`).
- **Väntar på Lelle:** skapa API-nyckeln `TIDSLAGER_ANTHROPIC_API_KEY` i valvet, Railway-tjänst med volym, sedan tjänstens adress i `profiles/standard.json` som `chatEndpoint`.
- Spårbarhet: byggt 2026-12-25 i `server/chat/` (tjänst, tester, README), `src/chat/`, `src/screens/chat/`, `src/theme/premium/chat.css`, `src/theme/premium/chat-input.css`, `src/nav/{routes.ts,useScreen.tsx,PremiumShell.tsx}`, `src/components/FactsSheet.tsx`, `src/profile/assertProfile.ts`, `docs/types.ts`, `profiles/standard.json`, `src/i18n/sv.json`.

## 2026-12-25 – Bildarkivet: alla bilder i Arkivet (Lelles önskemål, standard; val provisoriskt, väntar på Lelle)
- **Önskemål:** "Avdelningen arkivet måste berikas med bilder, kanske alla tillgängliga, sorterade på ett bra sätt för optimal upplevelse."
- **Gjort:** ny gren `bildarkivet` ("Bildarkivet") i läget Arkivet, bara i `profiles/standard.json` (efter Kartboken). enkel är orörd. Alla 26 051 poster av typen Foto, Bildkonst och Ritning som har bild och licens finns med. Varje bild bär titel, `tid` ordagrant, år, upphov, institution, licens, objekt-id, länk till posten och bild-URL.
- **Data:** `npm run build:bilder` (körs också av `npm run build:data`) strömmar `poster.jsonl` och skriver `public/data/bilder/`: `index.json` (38 kB, ordlistor och antal per årtionde och område) plus en fil per årtionde, delad under 400 kB. Totalt 62 filer, 5,1 MB. Raderna är kompakta listor (`PictureRow` i `docs/types.ts`).
- **Sortering (provisoriskt):** äldst först som Kartboken, ett kapitel per årtionde. Alla årtionden före 1600 (14 st med 1–2 bilder var) är ett gemensamt kapitel, "Före 1600". Bilder utan tolkbart år sist under "Utan årtal". En klistrig remsa med årtionden hoppar mellan kapitlen.
- **Filter (provisoriskt):** områdeschips (Gamla stan, Södermalm, Östermalm, City, samma mönster som Platsens tidslinje; bara ungefär hälften av bilderna hör till något av dem) och fritextsökning i titlarna. Sökningen hämtar alla årtiondesfiler en gång (cirka 5 MB okomprimerat).
- **Kort och bildsida:** kortet visar bild, år, titel och upphov (som Kartbokens rader). Bildsidan är den vanliga objektvyn med upphov, institution, licens, Spara, Dela, Om källan och länk till Stockholmskällan.
- **Bildfilen:** för 97 % av fotona är `bild` samma fil som `huvudfil`, ofta 1 000–2 600 px. Den används ändå, som för promenaderna, eftersom källan inte har mindre bilder. Korten laddas lat och bara för kapitel nära skärmen. Kortens bilder har markeringen `?galleri=1` så att servicearbetarens lilla bildcache (50 poster) inte trängs ut. De cachas bara i webbläsarens vanliga cache. Bildsidan och sparade bilder cachas som förut.
- Spårbarhet: byggt 2026-12-25 i `scripts/build-bilder.mjs`, `scripts/lib/pictures.mjs` (+ tester), `src/bildarkiv/`, `src/screens/arkivet/{Bildarkivet,PictureChapter,PictureCard,PictureDetail,DecadeStrip}.tsx`, `src/theme/premium/bildarkiv.css`, `src/pwa/cacheRules.ts`, `docs/types.ts`, `profiles/standard.json`, `src/i18n/sv.json`.

## 2026-12-25 – Bildspel i Dagens tidsresa på startsidan (Lelles önskemål, premium)
- **Önskemål:** "klicka/scrolla fram fler bilder, som ett bildspel" i Dagens tidsresa utan att gå till andra delar.
- **Gjort:** hjälten på startsidan (standard, premiumutseendet) är nu ett bildspel. Bild 1 är dagens tidsresa, därefter kommer alla andra godkända berättelser i den ordning som de kommande dagarna visar dem (`storySequence` i `src/content/pickStory.ts`, med test). Svep i sidled, knapparna Föregående/Nästa, räknaren "3 / 30" och piltangenterna. Ingen automatisk bläddring. Varje bild visar titel, år och hela källraden (upphov · institution · licens · Stockholmskällan ↗). Pappret under följer aktuell bild: berättelsens godkända text, källremsa, Spara och Dela. Bara aktuell bild och grannarna hämtas; fel visas per bild med Försök igen.
- **enkel orörd:** allt ligger i premiumkomponenter och CSS under `[data-look='premium']`.
- Spårbarhet: byggt 2026-12-25 i `src/screens/home/HeroSlides.tsx`, `src/screens/home/HeroSlide.tsx`, `src/screens/home/HomePremium.tsx`, `src/content/{pickStory,useDagens}.ts`, `src/theme/premium/hero-slides.css`, `src/i18n/sv.json`.

## 2026-12-25 – Fable-granskning av ny design, åtgärder (provisoriskt, väntar på Lelle)
- **Fable-grindvakten** granskade designen för standard före Lelles granskning. Utlåtandet och vad som gjordes står överst i `docs/FABLE-GRANSKNING.md`.
- **Måste 1–5 gjorda:** stoppen i en promenad öppnas i ett ark med text, bild och alla källfält (föregående/nästa stopp i arket); varje kortbild (startsidans hyllor, "Börja här"-kortet, promenadkortet) har en källrad med upphov, institution, licens och länk; listraderna i lägena visar lägets ikon i stället för en karta utan källa; tomma lägen och introduktionen visar alla fyra delarna; Mina gator och Släkten har en knapp till importen och en rad om hur man lägger in filen.
- **enkel och frysen:** enkel läggs inte ut på nytt från main utan Lelles ok. Bara `deploy.ps1 -Only standard` tills vidare (står i README). Byggs enkel om ska det ske ur taggen `enkel-v1.0`, om Lelle inte säger annat.
- **Frågor till Lelle:** se Frågor i Fable-loggen (avvikelsen mot `enkel-v1.0`, upphov utan slutparentes i källan, foton där `bild` är samma fil som `huvudfil`).
- Spårbarhet: byggt 2026-12-25 i `src/components/CardCredit.tsx`, `src/screens/har/WalkStopSheet.tsx`, `src/components/{BranchEmpty,BranchRow,EmptyState,PageHeader,Sheet,DetailCard}.tsx`, `src/screens/{home,mode,intro,har}/`, `src/data/useJson.ts`, `src/nav/backLabel.ts`, `src/theme/premium/`.

## 2026-12-25 – Kartprickar i Mitt Stockholm (tolkning, provisoriskt, väntar på Lelle)
- **Fables öppna fråga** (strykas eller eget delsteg): byggt som eget delsteg, sista punkten i steg 9.
- **Tolkning:** under en egen plats i Mina gator visas "Kartor som är markerade här": katalogens kartor vars markering i Stockholmskällan (`pins`) ligger inom 250 m från platsen, annars inom 1 000 m, högst 12, närmast först. Samma avståndslogik och radier som På väg förbi (`src/har/nearby.ts`). Varje karta har texten "Stockholmskällans markering, ungefär här", upphov, institution, licens och länk till posten, och öppnas i appen under platsen (`mina-gator/<plats>/<karta>`).
- **Position bara ur egna uppgifter:** `MyPlace` har nya valfria fält `lat` och `lon` (WGS84, skrivs för hand i `private/mina-platser.json`, decimalkomma går bra, båda eller inget). Platsens position gissas aldrig ur gatunamnet. Saknas den visas en förklaring i stället för kartor. Positionen jämförs bara på enheten, visas inte, och inga avstånd i meter visas per karta (prickarna är ungefärliga).
- **Profilen styr:** ny förmåga `features.mapPins`, `true` i standard. Valfri förmåga (`OptionalFeatureId`) som `share`: saknas i `profiles/enkel.json`, saknas = av, så enkel ser inte avsnittet och filen är orörd.
- **Filer:** `src/personal/placePins.ts` (logik), `src/screens/mitt/PlacePins.tsx`, `src/theme/placePins.css`, test i `src/personal/placePins.test.ts`. Mallen `scripts/mallar/mina-platser-mall.json` har fälten `lat` och `lon`.
- **Frågor till Lelle:** räcker 250/1 000 m och 12 kartor för en egen plats, och ska positionen kunna sättas i appen (standard har `editOwnPlaces`) i stället för i filen?

## 2026-12-25 – Funktioner kvar i standard: Promenader, Dela, Fable-rester
- **Promenader (UX 17, resten):** tryck på en siffra på promenadkartan rullar stoppraden till kortet och markerar det (kort och siffra får `is-selected`, kortet `aria-current`). Tryck på ett kort centrerar kartan som förut och markerar det. Träffytan är 28 px runt siffran på skärmen, omräknad till kartpixlar vid varje zoom. Nyckeltalen "1 km fågelvägen · 7 stopp" visas bara när längden går att räkna ut ur den inpassade kartan; annars bara antal stopp. Bilder på stoppkorten är inte gjorda.
- **Dela (UX 24):** knappen "Dela" på kartvyn och bildvyn. Delar titel, år som det står i `tid` (utelämnas när källan saknar år) och länken till posten i Stockholmskällan, aldrig appens egen adress, så inget om vägen dit (t.ex. Släkten) lämnar enheten. Telefonens delningsmeny om den finns, annars kopieras texten och länken med en synlig rad "Länken ... är kopierad". Går inget av dem visas länken som text. Ingen popup.
- **Brytaren:** `features.share` (`true` i standard). Ny typ `OptionalFeatureId` för funktioner som kommit efter frysen: de får saknas i profilen och saknas = av, så `profiles/enkel.json` är orörd. `assertProfile` godtar bara `true`/`false` när fältet finns.
- **Fable-rester:** `history.scrollRestoration = 'manual'` och På väg förbi-städningen runt `KartDetail` fanns redan; nu med test, och villkoret är en exakt segmentmatchning (`staysInBranch`). Gjort ur Kan vänta: långt tankstreck i promenadens titel och stoppnamn i `promenader:kontroll`, Tona räknar kartparen bara när filerna ändras (`useMemo`), `savedStore.test` städar sin `window`, Kartdetektiven nämnd i BYGGSEKVENS steg 9.

## 2026-12-25 – Ny design för standard: en meny, startsida med hero, tydliga nivåer (provisoriskt, väntar på Lelle)
- **Uppdraget:** Lelle 2026-12-25: samma meny syntes både till höger och nederst, ingen startsida med hero och premiumkänsla, oklart hur delarna hänger ihop. "Gör en mycket elegant och intuitiv UX/design för en premiumapp. Appen ska vara mobile native." Specen står i `docs/DESIGN-V2.md` (förslag 1 "Native first" som grund, med delar ur förslag 2 och 3).
- **Byggt (gren `wf/design-v2`, ej sammanslagen):**
  - *En enda meny:* flikraden Start, Här, Då och nu, Arkivet, Mitt Stockholm. Nederst på telefon, upptill på dator. Sidospalten och lägeskorten på startsidan är borta. Varje flik minns var man var under besöket; tryck på aktiv flik rullar upp eller går till flikens början.
  - *Startsida:* Dagens tidsresa som bild kant till kant under statusraden, med upphov, institution, licens och länk till Stockholmskällan synliga direkt. Texten ligger på ett pappersark under. Sedan hyllor som visar vad flikarna innehåller: Där du står, Ur kartboken (tio kartor över seklerna), Tona mellan åren, Kartdetektiven, Mitt Stockholm, och en kolofon.
  - *Tre nivåer:* läge (stor rubrik, "Börja här"-kort och lista "Mer i …"), gren (lägets ikon och namn ovanför rubriken, Tillbaka heter "‹ Här"), detalj (kartan på mörkt kartbord, texten på ett ark som glider över, Tillbaka heter "‹ Kartboken").
  - *Källan:* upphov, institution och licens alltid synliga under varje karta; "Om källan" öppnar alla fält i ett ark. "Dela" via telefonens delningsmeny där den finns.
  - *Tomma lägen* i åtta grenar och vid nätfel, med en katalogkarta och dess upphov. *Introduktion* i tre bilder första gången appen öppnas på startsidan (aldrig vid djuplänk).
  - *Inbyggd känsla:* sidövergångar, tryckåterkoppling, kort vibration vid svar och Spara (bara installerad app), statusradens färg över heron. Allt av vid reducerad rörelse.
  - *PWA:* `viewport-fit=cover`, Apple-metataggar, genvägar (Var är jag?, Kartboken, Tona mellan åren) bara i standard.
  - *CSS:* `premium.css` (932 rader) är delad i `src/theme/premium/` (20 filer, alla under 200 rader). Ett test kräver att varje regel ligger under `[data-look='premium']`.
- **enkel:** oförändrad i utseende och beteende. Inga ändringar i `index.css`, profilerna eller `tokens.looks.plain`. Byggd `index.html` och manifest är identiska med design-v2-grenens bas (e4db19d), bortsett från filhashar; mot `enkel-v1.0` skiljer apple-touch-icon (`icon-kartor-180.png`), maskable-posten för 512-ikonen och fältet `made` i datafilerna. *Rättat 2026-12-25 efter Fable-granskningen; meningen sa först "byte-identiska med före".* Det är en medveten avvikelse från frysen som Lelle får bekräfta. Delade skärmar ändras med en rad var.
- **Provisoriskt, väntar på Lelle:**
  1. Fliknamnet **"Start"** (alternativ "I dag").
  2. Kort fliknamn **"Mitt"** på smala telefoner under 424 px (alternativ: hela "Mitt Stockholm" i 10 px).
  3. Kartor och listor visar **bara upphov** under miniatyren, som i dag; detaljsidan visar allt.
  4. "Börja här"-grenar: Här → Kartan under fötterna, Då och nu → Tona mellan åren, Arkivet → Kartboken, Mitt Stockholm → Sparat (`src/nav/featured.ts`).
  5. Årtal i guld i listor, större (24 px) för kontrastens skull.
- **Inte gjort:** `fable-grindvakt` är inte körd (ska köras innan Lelle granskar). OSM-attributionen står kvar som förut under kartan, inte som glasbricka på kartan. Spårbarhet: byggt 2026-12-25 i `src/nav/`, `src/screens/home/`, `src/screens/mode/`, `src/screens/intro/`, `src/components/` och `src/theme/premium/`.

## 2026-12-25 – Utkast, provisoriska tolkningar och Fables frågor (Claude bedömde på Lelles uppdrag)
- **Uppdraget:** Lelle 2026-12-25: "Bedöm själv och gå vidare" med punkterna 1–4 i HANDOVER (utkasten, tolkningarna, Fables frågor, UX). Allt nedan är Claudes bedömning på det uppdraget och kan ändras av Lelle.
- **Utkasten:** en oberoende granskare jämförde varje mening mot postens `beskrivning` och `titel`. Alla tio höll. Godkända och flyttade till `content/forsvunnet/` (9) och `content/promenader/` (1) med `approved: true`. Ändringar, alla med källans ord:
  - *Allmänna barnhuset* (var "Barnhuset vid Drottninggatan"): bilden från 1896 visar det nya barnhuset på Norrtullsgatan, så rubriken är bredare och en mening säger vad bilden visar.
  - *Gamla Katarinahissen:* 10552 säger både "november 1935" (titeln) och "15 oktober 1935" (texten). Texten säger nu bara "samma år".
  - *Tullhuset vid Hornstull:* "flottbron från Liljeholmsstranden" (källans ord) i stället för "till Liljeholmen".
  - *Norrmalmsregleringen* (var "Klarakvarteren", id och fil bytta): se Fables fråga nedan.
  - *Promenaden,* stopp 3: "gungade en filmare på en stege" (källans ord) och 1736–42 med kort streck.
  - Licenser: Norrmalmsregleringens bild är CC-BY-NC-ND och Riddarholmskyrkans CC-BY-NC. Det går bra i v1, men en kommersiell profil måste filtrera bort dem.
- **Provisoriska tolkningar** (På väg förbi, Sparat, Utskrift, Försvunnet, Promenader, Kartdetektiven): står kvar som de är byggda. Undantaget är Sparat, där kartor nu öppnas på sin egen sida (se nedan). Markeringen "provisoriskt" gäller inte längre.
- **Fables frågor, natten 2026-12-24:**
  1. *Oxenstiernastatyn (31557):* kartans etikett intill symbolen är "HERCULES", så kartan namnger inte Oxenstierna där. Punkten är struken. 1909-bladet har nu 11 punkter, medelavvikelse 5,2 m (förut 5,0) och största 9,8 m. Appen visar fortfarande "5 m".
  2. *Klarakvarteren:* bytt till "Norrmalmsregleringen". Källan knyter huset vid Sergelgatan 12 till regleringen, inte till Klara.
  3. *Vart Spara leder:* en karta öppnas alltid på sin egen sida i Kartboken (`/arkivet/kartboken/<id>`), även när den sparades från Tona eller Försvunnet. Ett bokmärke ska leda till det man sparade. Foton har ingen egen sida utanför vyn de hittades i och behåller vägen dit (`src/saved/savedPath.ts`). Redan sparade poster behåller sin gamla väg.
  4. *Kartprickar i Mitt Stockholm:* ligger kvar i BYGGSEKVENS som ett eget, senare delsteg. På väg förbi täcker behovet ute. Prickarna i Mitt Stockholm hör ihop med Minnen och Mina gator, som väntar på Lelle.
- **Fables frågor, morgonen 2026-12-24:**
  1. *`mapLabel` för symbolpunkter:* valfritt när symbolen står där kartans egen text placerar den (Obelisken, statyerna, Tyska kyrkan i 31552). Punkten används inte om närmaste etikett namnger något annat. Regeln står vid `GeorefPoint` i `docs/types.ts`.
  2. *Promenadens bilder 1681–2011:* behålls. Rubriken gäller kartan, och varje bild visar redan sin titel och sitt år. Alternativen nära 1909 saknar egen beskrivning, så stoppen skulle förlora sin text (hård regel 1). Undantaget kunde ha varit 28772 "Riddarholmskyrkan 1908", men den ger bara en mening.
  3. *Kopior i Kartdetektiven:* ja, uteslutna. Nytt valfritt fält `made` på kartor (första året i `skapad`, bara när det skiljer sig från `year.from`). Kartor gjorda mer än tio år **efter** sitt år spelas inte (6 kartor, t.ex. 9869 "1674 års karta … (från år 1916)"). Kartor med `skapad` **före** sitt år behålls: 1899- och 1909-bladen har `skapad` 1862, när serien började, och är inga kopior.

## 2026-12-24 – Premiumutseende för standard (UX-översynen)
- **Lelle valde:** bygg förslag 1–21 ur `docs/UX-OVERSYN.md` (Måste och Bör), med rapportens visuella riktning (varmt papper, oxblodsröd accent, guld för detaljer, mjuka skuggor).
- **Brytaren:** nytt profilfält `look` (`"premium"` i standard, saknas i enkel = `"plain"`). `applyTheme` skriver `data-look` på `<html>` och väljer tokengruppen `premium` i `tokens.json`. All ny stil ligger i `src/theme/premium.css` under `[data-look='premium']`. Komponenter läser `premium` ur `src/profile/look.ts`, aldrig profilens id (hård regel 5). Ett fält i stället för flera feature-flaggor, eftersom allt hör till samma utseende.
- **enkel:** samma tokens och samma markup som förut i de delade komponenterna (ZoomShell, ItemFacts, LoadState, DagensCard, ModeScreen). Test `look.test.ts` låser att enkel får de gamla färgerna. Skärmbild av enkel på utvecklingsservern visade oförändrad kartvy. enkel byggs ändå bara från `enkel-1.x`.
- **Byggt:** helskärmskarta med källrad, kartan kant till kant med runda ikonknappar, kompakt sidhuvud, Dagens tidsresa som omslag, bildkort för lägen och grenar (kartbilder ur katalogen, `cardImages.ts`), flikar med ikoner, typskala och tre knappnivåer, faktaruta, desktop med sidospalt och två kolumner, Kartboken som galleri, skelett och mjuk intoning, rörelse (av vid reducerad rörelse), Kartan under fötterna med kartan först och flytande knapp, Tona med reglaget på kartan, Promenader med stoppkort, Kartdetektiven med färgåterkoppling, lugnare felrutor, kortare introtexter.
- **Inte gjort ur 1–21:** illustrationer och länkar i tomma tillstånd (punkt 20, bara lugnare felrutor), tryck på en siffra på promenadkartan som rullar till stoppet (punkt 17, bara kort till karta). 22–25 väntar.

## 2026-12-24 morgon – Fable-granskning av Promenader, Kartdetektiven och 31552 (provisoriskt, väntar på Lelle)
- **Fable: GODKÄND MED ÄNDRINGAR.** Genomfört utan fråga enligt nattbeskedet: Måste 1 (Kartdetektiven säger "daterad", inte "från", eftersom `tid` kan vara avbildat år på en senare kopia), Bör 1 (promenadens bilder visar titel och år, t.ex. "Riddarholmskyrkan, interiör i maj 2011, 2011"), Bör 2 (Kartdetektiven förladdar bilden och visar fel med Försök igen, svarsknapparna först när bilden finns), Bör 3 (knapparna visar bara årtal), Bör 4 (På väg förbi glömmer positionen även när man lämnar via en karta), Kan vänta 1, 3 och 4. Övriga kan-vänta ligger kvar.
- **Fables nya frågor till Lelle:** punkter utan kartetikett (`mapLabel` krav eller valfritt för symbolpunkter), promenadens bilder från 1681–2011 under "1909 års karta", och om kopior ska uteslutas ur Kartdetektiven.

## 2026-12-24 natt – Fable-granskning av natten och 1909 översiktsblad (provisoriskt, väntar på Lelle)
- **Fable: GODKÄND MED ÄNDRINGAR** (FABLE-GRANSKNING.md). Enligt nattbeskedet genomfördes utan fråga: Måste 1 (Tona visade medelavvikelserna i omvänd ordning, nu med årtal: "26 meter för 1855 och 5 meter för 1909"), Bör 1 (Katarinahissen: "den nya trafikpunkten Slussen, som invigdes 1935" i stället för "nya Slussen"), Bör 2 (På väg förbi glömmer positionen när man lämnar grenen på annat sätt än via en listad karta), Bör 3 (Ta bort-knapparna i Sparat har postens namn för skärmläsare), Bör 4 (Utskrift kräver även `features.print`), Bör 5 (texten "Det gick inte att spara i den här webbläsaren." när lagringen vägras), Kan vänta 2 (`src/screens/tona/` heter nu `src/screens/da-och-nu/`), 5 (SaveButton lägger inga lyssnare när profilen saknar Sparat) och 7 (kontrollskriptets begränsning i kommentaren). Övriga kan-vänta ligger kvar. Fables fyra frågor väntar på Lelle (Oxenstiernastatyn utan etikett, rubriken Klarakvarteren, vart Spara leder, kartprickar i Mitt Stockholm).
- **1909 "Gustaf Adolfs torg" (31552)**, översiktsblad 1:4000 med norr uppåt (Norrmalm, Gamla stan, norra Södermalm): 13 punkter (kyrkor, Nationalmuseum, Obelisken, fyra statyer), affin, medelavvikelse 5,0 m, största 9,3 m. Karl XII:s staty ströks: symbolen jag valt låg 73 m fel.
- **Tona hoppar över par från samma år** (31552 och 31557 är båda 1909). Nya paret 1855 och 1909 översikt.
- **Minnen byggs inte:** minnen är privat data (hård regel 3). Format (import från `private/` som Släkten, eller skrivas i appen) är Lelles beslut.

## 2026-12-24 natt – Kartdetektiven (tolkning, provisoriskt, väntar på Lelle)
- Tolkning: gissa årtalet. En detalj ur en karta, tre årtal, sedan hela kartan med källfält. Inga egna texter, bara katalogens bilder och fält. Kartor med vid datering (t.ex. "1500 till 1980") spelas inte.

## 2026-12-24 natt – Promenader (tolkning och ett utkast, väntar på Lelle)
- Tolkning: kurerade promenader med numrerade stopp på en inpassad karta, bild och källtext per stopp, egen position på samma karta. Ingen ruttlinje (vi har inga gator att följa), längden anges fågelvägen.
- **Utkast "Gamla stan på 1909 års karta"** (7 stopp: Gustav III:s staty, Finska kyrkan, Storkyrkan, Stortorget, Tyska kyrkan, Riddarhuset, Riddarholmskyrkan), alla med 1909-bladets egna etiketter. `npm run promenader:kontroll`: 0 problem. Riddarholmskyrkans bild är CC-BY-NC.
- `DetailCard` delas nu av Försvunnet och Promenader.

## 2026-12-23 natt – Försvunnet Stockholm (tolkning och utkast, väntar på Lelle)
- Tolkning: platser som inte finns kvar, berättade med Stockholmskällans egna texter, med nål på en inpassad karta när kartan själv namnger platsen. Kandidater söktes i råfilen med ett skript (ord som "revs", "fylldes igen", "brann ner"), 246 träffar.
- **9 utkast** i `content/forsvunnet-utkast/` (`approved: false`, syns bara på utvecklingsservern, inte i bygget): Fatburssjön och Eldkvarn med nål på 1855-kartan ("Fatburs Sjön", "Eldqvarn"), samt Gamla Operan, Gamla Katarinahissen, Träsket, Barnhuset vid Drottninggatan, Tullhuset vid Hornstull, Klarakvarteren och Gamla Kungsholmsbron utan nål (kartan namnger dem inte, eller de saknas på kartan). `npm run forsvunnet:kontroll`: 9 platser, 0 problem. Klarakvarterens bild är CC-BY-NC-ND (tillåtet i v1).
- Faktakontrollen är bruten ut ur `story-check.mjs` (`checkText`, `sourceTextOf`) så att den kan köras mot flera poster. Detaljfilerna för platsernas poster skrivs till `public/data/dagens/<id>.json` som för Dagens.

## 2026-12-23 natt – Utskrift i appen (tolkning, provisoriskt, väntar på Lelle)
- Tolkning: utskrift av zoombilden (cirka 3 000 px) med full källrad, A4 eller A3, riktning efter kartans form. Provat med Chromes PDF-utskrift: en A3-sida, kartan fyller bredden, rubrikrad och flikar dolda. För stora tryck finns `npm run a3` ur huvudfilen.

## 2026-12-23 natt – Sparat (tolkning, provisoriskt, väntar på Lelle)
- Tolkning: bokmärken. "Spara" under varje karta och bild i standard, listan under Mitt Stockholm › Sparat, nyast först, öppnar posten i den vy den sparades från. Bara localStorage i den här webbläsaren: ingen synk, ingen export. Enkel har inte grenen och visar ingen knapp (profilens `modes`, inte profil-id).

## 2026-12-23 natt – På väg förbi (tolkning, provisoriskt, väntar på Lelle)
- SPEC beskriver inte grenen. Tolkning: kartor vars markering i Stockholmskällan (`pins`) ligger nära där man går, uppdaterat medan man rör sig. 250 m, annars 1 000 m, högst 30. Kartan öppnas i grenen (`pa-vag-forbi/<id>`), så Tillbaka leder till listan. Lätt att ändra om Lelle menade något annat.

## 2026-12-23 natt – Steg 9 del 2: 1909-bladet och Tona mellan åren (tekniska val, ingen GRIND)
- **1909 "Staden inom broarna" (31557)** inpassad med 12 punkter: kyrkor, Riddarhuset, Börshuset och fem statyer som stod där 1909 (Gustav III 1808, Obelisken 1799, Birger Jarl 1854, Gustav Vasa på Riddarhustorget, Gustav II Adolf). Karl XIV Johan utesluten eftersom statyn är flyttad under Slussenbygget, Sankt Göran på Köpmantorget eftersom kopian kom 1912. Affin, medelavvikelse 5,0 m, största 9,8 m (Börshuset, stor byggnad). Kartan har norr åt vänster.
- **1733 (8560) väntar:** i 3000 px är kyrkorna bokstäver ur en teckenförklaring och går inte att peka ut säkert. Bladen 31581–31592 har högre upplösning men är tolv separata kartor.
- **Tona:** botten är kartan med minst meter per pixel (mest detalj), alltså 1909-bladet, och 1855 läggs ovanpå. Reglaget går alltid från äldre till nyare karta, oavsett vilken som är botten. Båda kartornas källfält visas.

## 2026-12-23 – Steg 9 del 1: Kartan under fötterna och kartpunkter (tekniska val, ingen GRIND)
- **Pilot 1855 (9736), inte 1909:** zoombilderna för 31530 (1909) och 9895 (1899) är titelblad. 1909 finns bara som 12 blad. 1855 "Vägvisare inom Stockholm" är hela staden med norr uppåt (Lelle godkände 2026-12-23).
- **Kontrollpunkter:** 12 byggnader som fanns 1855 och finns kvar (kyrkor, Kastellet, Gamla observatoriet, Stora Blecktornet). Koordinater ur OSM via Nominatim, med OSM-id per punkt, aldrig ur stadens lager. Pixlarna är satta av Claude utifrån kartans egna etiketter (t.ex. "St Catharina Kyrka", "Castellet") i förstorade utsnitt, och kontrollerade genom att räkna fram varje punkt utan den själv. Långholmen, Klara, Sabbatsberg och Tyska kyrkan uteslöts eftersom byggnaden inte gick att peka ut säkert.
- **Metod affin, låst i filen:** medelavvikelse 25,7 m, största 42 m (Maria Magdalena). Polynomet gav 23,3 m men kan svänga i kanterna med 12 punkter. Kartan är monterad i 20 delar på väv, och skarvarna ger en del av felet.
- **Nålen:** ringens radie är kartans medelavvikelse och telefonens noggrannhet sammanlagt (rot ur kvadratsumman), avrundad uppåt till 5 m. Nålen behåller sin storlek vid zoom, ringen följer kartan. Positionen följs med `watchPosition` först när man trycker "Visa var jag är" och bara medan skärmen är öppen, och hamnar aldrig i rutt, lagring, logg eller nätanrop.
- **Verktyget `#/georef/<id>`** finns bara på utvecklingsservern (`import.meta.env.DEV`, lazy import). Koden finns inte i bygget; bara dess strängar i sv.json (cirka 1 kB).
- **Kartpunkter (GRIND 7 fråga 3):** `npm run fetch:mappins`, 375 anrop i 1/s, 0 fel, 361 kartor med 1 481 punkter (14 hade bara platshållaren). EPSG:3011 räknas om till WGS84 med Lantmäteriets formler (`scripts/lib/sweref.mjs`). Rådata i `data/kartpunkter.json` (gitignored, som `kartor-filer.json`), i katalogen som `pins`. Ombyggnaden av public/data ändrade inget annat än `pins`. Punkterna visas inte än (kartprickar i Mitt Stockholm är ett senare delsteg).
- **Fable-granskning (GODKÄND MED ÄNDRINGAR), Lelles val:** Måste 1 (ringen var en ellips, nu rund, test i `pinStyle.test.ts`) och Bör 1–3 (antal kontrollpunkter i kartlistan via `MapRow note`, README för `fetch:mappins`, text i stället för vit skärm vid trasig punktfil, `fotter.badFile`) genomförda. Bör 4 genomförd efter svaret på fråga 1. Kan vänta 1–6 ligger kvar.
- **Fables fråga 1, kartprickar:** visas med texten "Stockholmskällans markering, ungefär här" och länk till kartans post (SPEC §5).
- **Fables fråga 2, ringen:** som nu, ett typiskt fel (1 sigma), inte fördubblad.
- **Arbetssätt från 2026-12-23 kväll:** Lelle bad om att bygga vidare i flera steg under natten utan att stanna och fråga. Vid en GRIND körs Fable, det rekommenderade alternativet väljs provisoriskt och loggas som "provisoriskt, väntar på Lelle". Ingen deploy.

## 2026-12-23 – GRIND 7, georeferering i steg 9
- **Fråga 1, väg:** hybrid. Egen georeferering (B1) av 1909, 1855 och 1733 med kontrollpunkter på zoombilderna och `src/georef/`, licensrent (CC-BY) och offline. Stadens lager `WMS_UTBF_*` (väg A1) används först efter skriftligt medgivande, eftersom licensen förbehåller alla rättigheter. A1 byggs inte i appen före svaret.
- **Fråga 2, brevet till dpmap@stockholm.se:** vänta. Inget brev förrän B1 visar att stadens lager behövs. Medveten avvikelse från Fables rekommendation; A1 ligger därmed vilande.
- **Fråga 3, `pa_karta`-koordinater:** ja, nu. Engångshämtning vid bygget via `getmappin` (1 anrop/s, platshållaren 1234/1234 filtreras bort, EPSG:3011 med X = northing räknas om till WGS84), lagras i katalogen med källhänvisning. Visas som "ungefär här", inte som kartans utbredning. Används för kartprickar i Mitt Stockholm.
- **Fables fråga 1 (enkel och delad kod):** enkel hålls fryst. Buggrättningar i enkel görs bara på grenen `enkel-1.x` (från `enkel-v1.0`), med enbart rättningen cherry-pickad. ItemFacts- och DecadeScreen-ändringarna i `c31f011` följer inte med.
- **Fables fråga 2 (oanvänd kod):** besvarad av valet av hybrid, `src/georef/` används i B1.
- **Fables Bör-punkter, alla genomförda:** (1) enkel-regeln ovan och i HANDOVER, (2) typerna i `src/georef/transform.ts` flyttade till `src/georef/types.ts` (231 → 169 rader, återexporteras), (3) API-namnen i GRIND 7-underlaget rättade med markering `[rättat 2026-12-23 ...]`. Kan vänta-punkterna 1–6 ligger kvar. `npx tsc -b` rent, `npm test` 234 av 234.
- Underlag: Fables GRIND 7-underlag och kodgranskningen (GODKÄND) i FABLE-GRANSKNING.md.

## 2026-12-23 – Agentflöde: förbättringar i standard och grund för steg 9 (ingen GRIND)
- **Gjort (`c31f011`):** OSM-attributionen lyder "Gatunamn från OpenStreetMap (om upphovsrätten). © OpenStreetMap-bidragsgivare" med länk till openstreetmap.org/copyright. A3-skriptet upprepar inte årtalet när titeln redan slutar med det. Test som låser ZOOM_IMAGE_PATTERN mot ZOOM_BASE_URL. Efter sista "Visa fler" flyttas fokus till statusraden "Visar alla {count}.". "Öppna originalet" döljs när full = thumb och fullBytes saknas (kartor berörs inte). Faktakontrollen känner igen talord (två till tolv, hundra, tusen; inte en/ett). Manifestets färger läses ur tokens.json. includeManifestIcons: false, så ikonerna förcachas en gång.
- **Gjort (`7935350`):** georefereringsmatematik i `src/georef/`: Helmert (2+ punkter), affin (3+), andragradspolynom (6+, väljs automatiskt först från 8), lokalt metriskt plan med normalisering, bakåtfunktion (Newton för polynomet), residualer i pixlar och meter, RMS, avvisning av för få, sammanfallande och kollinjära punkter. Felkoder i GeorefError för senare översättning. Inget UI, inga strängar.
- **Hoppat över:** typ i länken (punkt 12) ändrar routing som enkel delar och kräver beslut om länkformat. touchTarget per profil kräver ändring i den frysta profiles/enkel.json. CATALOGUE_PATTERN behöver ingen ändring (Workbox matchar korsursprung bara från index 0). Panorering vid skala 1 kräver prov på riktig enhet. Var documents ska visas och om exportedAt ska visas kräver Lelles beslut. Bilagor med samma filnamn var redan hanterat i slakt-mall.json.
- **Prov:** `npx tsc -b` rent, `npm test` 234 av 234 gröna. Ingen deploy.

## 2026-12-15 – Steg 8, Här version 1 (tekniska val, ingen GRIND)
- **Bilder härifrån** (`#/har/bilder-harifran`, bara standard; enkel har varken läget `har` eller `features.geolocation`). Knappen "Använd min position" → Geolocation API → Nominatim reverse (`zoom=17`, `accept-language=sv`) → samma gatumatchning som Mina gator (`findStreet`) → gatans album på `#/har/bilder-harifran/<slug>`. Positionen hamnar aldrig i adressraden, bara gatans slug.
- **Nominatims policy** (`src/har/reverseGeocode.ts`): högst ett anrop per 10 s (tidpunkten i localStorage, så det håller över omladdning), svar cachade per 50 m (högst 50 poster, koordinater avrundade till 4 decimaler, bara i den här webbläsaren), Referer med appens origin (webbläsaren skickar den, `referrerPolicy` satt), attribution "© OpenStreetMap-bidragsgivare" med länk i vyn, ingen autocomplete. Fel loggas bara med feltyp.
- **Fallback:** listan "Välj gata" ur katalogens eget gatuindex, filtreras lokalt (aldrig mot Nominatim). Visas alltid under knappen och är enda vägen när profilen saknar geolocation eller webbläsaren nekar.
- **Frysen:** steg 8 läggs bara ut för standard (`deploy.ps1 -Only standard`). `enkel` står kvar på `enkel-v1.0`.
- **Prov:** enhetstester för avstånd, cache, strypning, URL och tolkning av svaret, och ett riktigt anrop från Node (Mariatorget gav Swedenborgsgatan, som finns i katalogen). Webbläsarprovet blev inte av: DevTools-webbläsaren var låst av en gammal instans och Chrome-tillägget var inte anslutet. Lelle provar på telefon efter deploy.

## 2026-12-15 – GRIND 6 godkänd, `enkel` fryst
- Lelle godkänner julversionen utifrån webbläsarprovet (posten nedan). Taggen `enkel-v1.0` sätts på `ad71cd2`, som är utlagd för båda profilerna (deploy 2026-12-15 08:33).
- **Medveten avvikelse:** enhetsprovet på Chromebook och Android (BYGGSEKVENS steg 7) görs efter frysen. Kvar att prova: installation som ikon, "Lagringen är beständig", nyp-zoom och tvåfingerdrag, bakåtpilen och Alt+Vänsterpil med riktig bilaga, telefonens bakåtgest, stort foto, USB-importen. Fel som hittas rättas som buggrättningar och når mottagaren automatiskt (autoUpdate, två starter).
- Gäller fortfarande: ny flik för bilagor och externa länkar om E5/E8 faller (fråga 2).
- Efter frysen: bara buggrättningar i `enkel`.

## 2026-12-14 – GRIND 6 (julversionen, Fable: GODKÄND MED ÄNDRINGAR)
- Lelle godkänner alla åtgärder: Måste 1–3 och Bör 1–7.
  - A3-skriptet läser största rasterbilden i PDF-huvudfiler och rapporterar ungefärlig dpi (varning under 150), och faller tillbaka på zoombilden när PDF-sidan är roterad.
  - `deploy.ps1` stoppar vid osparade ändringar och skriver källcommitten i deploy-committen, så att taggen `enkel-v1.0` kan sättas på det som ligger ute.
  - `docs/PROV-CHROMEBOOK.md`: rätt knapptexter, bakåtvägen ur dokument och Stockholmskällan provas med fönstrets pil eller Alt+Vänsterpil, hela importadressen, offline-förväntan för Dagens tidsresa, Android-del (H), A3-punkt.
  - HANDOVER: hur en buggrättning når mottagaren efter frysen. README: `npm run a3`.
- Fråga 1 (ikonen): `enkel` får en egen ikon, en vikt karta med vatten och gator (`public/icon-kartor.svg`, `-192.png`, `-512.png`, motivet inom säkra zonen för maskable). Profilen har nytt fält `icon` (filnamnsbas), som vite.config.ts och index.html läser. Standard behåller platshållaren `icon` tills vidare. Ett test kontrollerar att varje profils tre ikonfiler finns.
- Fråga 2 (bakåtvägen): avgörs av provet E5/E8. Saknas en synlig bakåtväg i appfönstret sätts `features.externalLinksInNewTab` till `true` i `profiles/enkel.json`, som buggrättning även efter frysen. Fungerar den står GRIND 3-beslutet kvar.
- Fråga 3 (ordning): båda byggena läggs ut nu med `deploy.ps1`. Sedan Chromebook-provet, sedan GRIND 6-svaret, sedan taggen `enkel-v1.0` på källcommitten som deploy-committen anger.
- Fråga 4 (Släkten): julversionen fryses med Släkten och Mina gator tomma i bygget. Datan importeras på enheten senare och påverkar inte frysen.
- **Webbläsarprov av en testagent** (lokalt mot samma bygge, bara påhittade exempeldata, borttagna efteråt): B1, C1–C4 (`zoom` 200/cors, `bilder` 0/opaque, max 50), D2, D4, D5 (inga privata poster i cacharna), E3, E4, F1–F3, F5 och H2 OK. D3 ger "inte beständig" i vanlig flik, som väntat. Två fel hittades och rättades: Tillbaka lade till en ny historikpost (bakåtgesten ledde in i skärmen man just lämnat), och långa källänkar gjorde kartsidan bredare än mobilskärmen.
- Lelle godkände båda rättningarna. Tillbaka stegar nu bakåt i historiken när föräldern är föregående post (`src/nav/historyStack.ts`: löpnummer i history.state, sökvägar i sessionStorage, överlever omladdning), annars vanlig länk. `.meta` radbryter långa strängar. Fable: GODKÄND, och Lelle godkände båda Bör-punkterna (omtaggning av index, `scrollRestoration = 'manual'`).
- Noterat, inte ändrat: på telefon hamnar de fyra knapparna under Dagens tidsresa, under skärmkanten.
- Själva godkännandet av julversionen återstår (efter Lelles prov av det som bara går på riktig enhet).
- Steget skapade `scripts/a3-tryck.mjs` med `pdf-lib` som ny devDependency (bara för A3-filen, följer inte med i appen).

## 2026-12-14 – GRIND 5 (integritet, Fable: GODKÄND MED ÄNDRINGAR)
- Lelle godkänner alla åtgärder: Måste 1 (filtret kräver ett dödsår, inte vilken text som helst) och Bör 2–9. Bör 1 (ta bort den gamla kopian `src/private/`) gör Lelle själv, eftersom behörighetsregeln stoppar byggsessionen.
- Församlingskopplingen via stadsdelskartor (posten 2026-12-13 nedan) bekräftas: Hedvig Eleonora till Ladugårdslandet 1850, Ulrika Eleonora och Kungsholm till Kungsholmen 1847, Storkyrkan och Nikolai till Gamla stan 1848, Maria Magdalena till Maria församling 1850.
- Exemplen i mallarna är påhittade och får ligga kvar i repot.
- Mottagaren är inloggad i Chrome med synk påslagen. Därför får adressraden bara neutrala nummer (`p1`, `plats1`, `gata-0`): inga namn, gator eller egna id:n (Bör 4).

## 2026-12-13 – Steg 6 (tekniska val, före GRIND 5)
- **Ingen GEDCOM än.** Huvudvägen är mallen: `npm run slakt` kopierar `scripts/mallar/slakt-mall.json` och `mina-platser-mall.json` till `private/` första gången. Nästa gång filtreras levande personer bort och `private/slakt.json` och `private/mina-platser.json` skrivs. Skriptet skriver bara ut antal. `scripts/gedcom-till-json.mjs` byggs bara om en GEDCOM-fil finns senast 2026-12-16 (BESLUT 2026-12-13).
- **Filtret finns på ett ställe:** `src/personal/living.ts`. Det körs både av skriptet (Node kör TypeScript direkt, Node 22.18 eller senare krävs, Lelle har 25.4) och igen vid importen på enheten. Regeln: personen behålls bara om födelseåret är känt och personen har ett dödsdatum eller är född 1930 eller tidigare.
- **Kodmappen heter `src/personal/`, inte `src/private/`.** Regeln `private/` i `.gitignore` matchar mappar med det namnet på alla nivåer, så koden hade aldrig kommit med i git. Regeln behålls bred, eftersom den skyddar data. Behörighetsregeln för skalkommandon stoppar också allt som heter private.
- **Importen** (`/#/import`) avgörs före lägesuppslaget (`resolveScreen` i `src/nav/routes.ts`, med test), och bara om profilen har `features.import`. En knapp tar emot alla filer på en gång: JSON-filer läses som data, allt annat sparas som bilagor under sitt filnamn. Sidan visar bara antal, namnen på filer som inte kunde läsas och resultatet av `persisted()`. Fel loggas bara med feltyp, eftersom JSON-felmeddelanden kan citera filens innehåll.
- **Församlingskartor:** en karta hör till en församling när titeln har församlingens namn följt av "församling" (Küsel 1847–51: Jacob, Klara, Adolf Fredrik, Katarina, Johannes, Maria). Stavningar som Jacob och Jakob behandlas lika. Fyra församlingar saknar egen titel och kopplas till Küsels karta över stadsdelen: Hedvig Eleonora till Ladugårdslandet 1850, Ulrika Eleonora och Kungsholm till Kungsholmen 1847, Storkyrkan och Nikolai till Gamla stan 1848, samt Maria Magdalena till "Maria församling" 1850. Länken visar kartans egen titel, inte vår koppling. **Lelle bekräftar kopplingen vid GRIND 5.**
- **Kartor från tiden** (Mina gator): upp till tre kartor över hela staden, valda på titeln (till exempel "års karta över Stockholm" och "Stockholmskarta"), högst 25 år från platsens år. Förslag, utställningar och liknande är uteslutna. En plats utan år får inga kartor.
- **Inte med till jul:** bilder per kvarter (katalogen har inget kvartersindex) och kartprickar (steg 9). Ett kvarter utan gata visar texten att inga gatubilder hittades.

## 2026-12-13 – Efter Fable-kontroll steg 4–5 (Fable: UNDERKÄND)
- Lelle godkänner alla åtgärder: Måste 1 (datafil per berättelse i Dagens tidsresa), Bör 2–4 och 6, och Bör 8 (importrutten), som görs först i steg 6. Berättelsen om järnvägstunneln skrivs om enligt Bör 7 och går tillbaka till utkast för nytt godkännande.
- Tidslinjen visar 60 rader åt gången bakom "Visa fler" (fråga 1).
- Kartmakartexterna (fråga 2): Lelle godkänner de 14 i kurera före frysen. Tills dess ligger de som utkast och följer inte med i produktionsbygget (Bör 5, väg a).
- Tidsplan (fråga 4): GEDCOM-skriptet byggs bara om en GEDCOM-fil finns senast 2026-12-16. Annars blir det bara mallen för en manuell lista. A3-filen och enhetsprovet på Chromebook ligger kvar i steg 7 (fråga 3 och 4).
- Områdena (Bör 6): `content/platser/omraden.json` används inte. Områdena definieras i `scripts/lib/areas.mjs` (mönster vid bygget), i `profile.defaultAreas` (vilka som visas) och i `sv.json` (namn). Den tomma mappen `content/platser/` tas bort.

## 2026-12-12 – Släkten till jul (beslutet som var planerat till 2026-12-04)
- Lelle vill ha Släkten med i julversionen av `enkel`.
- Underlaget är "väldigt blandat material". Mängd personer och bilagor är okänd. Därför följer steg 6 spec fullt ut: mallen `private/slakt-mall.json` (`source: 'manual'`) är huvudvägen, `scripts/gedcom-till-json.mjs` byggs om någon del finns som GEDCOM, bilagor av typen dokument och foto stöds, och listan får sökning när den har fler än 20 personer.
- Ordning: steg 5 (Då och nu) först, sedan steg 6, enligt BYGGSEKVENS. Lelle valde detta trots den kortare marginalen före 2026-12-20.

## 2026-12-12 – Steg 4 (Lelle har kurerat)
- Lelle gick igenom alla 27 utkast i `npm run kurera`. Alla godkändes, inga avvisades och ingen text ändrades. `content/dagens/` har nu 30 godkända berättelser och `content/dagens-utkast/` är tom.
- Efter kureringen: `npm run kurera:kontroll` ger 30 berättelser och 0 problem, 125 tester är gröna och typkontrollen är ren.
- Kvar: de 14 kartmakartexterna (`approved: false`) och beslutet om släktforskningsmaterial (planerat till 2026-12-04, ännu inte loggat).

## 2026-11-30 – Steg 4 (tekniska val, ingen GRIND)
- 27 nya berättelser skrivna av fyra subagenter (en per område) ur kandidater som `scripts/kurera-kandidater.mjs` plockar ur råfilen (bild, beskrivning på minst 200 tecken, årtal, spridning över årtionden). Tillsammans med de tre godkända blir det 30: Gamla stan 7, Södermalm 7, Östermalm 6, City 7 (+ de tre befintliga).
- Mekanisk kontroll: `npm run kurera:kontroll` (`scripts/lib/story-check.mjs`) kräver att varje tal och egennamn i texten finns i postens fält, 2–4 meningar, rätt källänk, inga långa tankstreck och inga dubbletter. Alla 30 klarar den. Kontrollen bevisar inte att texten är sann, bara att inget nytt namn eller tal har tillkommit. Du läser fortfarande varje text.
- Mappar: `content/dagens/` = godkända (byggs in), `content/dagens-utkast/` = utkast (bara dev-servern), `content/dagens-avvisade/` = avvisade (byggs aldrig in). Det stänger Fables punkt 9 för Dagens tidsresa: verifierat att bundlen saknar utkasttexterna. Kartmakartexterna (`approved: false`) ligger fortfarande i bundlen.
- `npm run kurera` startar en lokal sida på http://127.0.0.1:4310 (bara på den här datorn). Godkänn flyttar filen till `content/dagens/` med `approved: true`, Avvisa flyttar den till `dagens-avvisade/`, och texten kan ändras innan.
- Rättat undervägs: Blodbadstavlan fanns i både Gamla stan och Södermalm (behålls under Gamla stan), Tillaeus karta i både Södermalm och City (behålls under City), och Kornhamnstorg visade Gamla stan (utbytt mot tre nya Södermalm-poster).
- Att titta extra på: 8705 (Hilleströms eldsvåda) liknar motivet i 4749. 20560 (järnvägstunneln) nämner inte Södermalm i posten, bara Slussen och Peter Myndes backe. 3931 (Hötorget) har en beskrivning som handlar om Kornhamnstorg.

## 2026-11-30 – GRIND 4 (steg 1b–3, Fable: GODKÄND MED ÄNDRINGAR)
- Lelle: "Åtgärda och låt fable granska". Efter utlåtandet svarade Lelle på Fables frågor och bad om att gå vidare utan Chromebook-test. Alla punkter under Måste och Bör genomförs.
- Fråga 1, personer med 1–2 kartor: de får en avslutande rad "Fler kartmakare" på Kartmakarna, bara namn och antal, utan egna sidor.
- Fråga 2, alias: sammanslagningar som bara går att koppla via sammanhanget är tillåtna, och varje alias loggas här. Tabellen ligger i `scripts/lib/maker-aliases.mjs`.
  - "Påhlman, A.E" = August Emanuel Påhlman (samma kartserie och medskapare).
  - "Nils Hanzon" = Hanzon, Nils (1884-1966) (samma kartserie).
  - "Hellberg, H." = Hellberg, Henning (1861-1934) (samma kartserie, ligger bredvid Påhlman, A.E).
  - Inte sammanslaget: "Burg (Junior), Hieron von der" blir en egen person (Hieron von der Burg (Junior)), eftersom posten inte säger att det är samma person som Hieronymus von der Burg (1730-1811).
  - Handgjorda delningar utan alias: "Bengtsson, Lars, Stockholms stadsmuseum", "Brodin, Rudolf, Dahlman, C. E.", "Jansson, Konrad, Essen, Thure", "Hedlund, G, Gillberg, Axel (1859-1928)", "Generallantmäterikontoret, Lundgren, Carl Gustaf (1779-1854)", "Stockholms fastighetsregisterkontor, Långström, Carl Rickard (1899-1984)", "Topografiska corpsen, Alfred Bentzer (1856-1915)", "W. B. Clark, B. R. Davies". Skrivfelet "Mentzer, Thure von (1807-1892" rättat. "(f. 1941)" och "(f. 1946)" tas bort ur namnet.
  - Resultat: Påhlman 146 kartor, Bentzer 26, Hellberg 16, Hanzon 10. 14 personer har egen sida (Rudolf Brodin tillkom med 3). Alla 28 institutioner har ett organisationsord; standardvärdet är nu person, så ett felklassat namn blir osynligt i stället för felaktigt visat som kartverk.
  - Institutioner med olika stavning ("Stockholms stadsingenjörskontor" och "Stadsingenjörskontoret, Stockholms stad") är inte sammanslagna. Det väntar på Lelles beslut i kureringen (BESLUT 2026-11-27).
- Fråga 3, stora originalfiler: `enkel` döljer "Öppna originalet" över 20 MB (`maxOriginalBytes` i profilen, 20 × 1024 × 1024 byte) och visar i stället en text med filstorleken och länken till posten. `standard` har ingen gräns.
- Fråga 4, Chromebook-prov: Lelle avstod ("gå vidare utan test"). Ej provat på riktig enhet: nyp-zoom på pekskärm, tvåfingerscroll med trackpad över kartan, Tillbaka-positionen i listan, och att cachen `zoom` får status 200 och `bilder` status 0 i DevTools. Kvar att prova före frysen 2026-12-20.
- Måste 2: de 14 utkasttexterna i `content/kartmakare/` är skrivna om med både första och sista årtal ur katalogen ("daterade mellan X och Y") och utan antal. De är fortfarande `approved: false`.
- Bör 3 och 4: scrollposition och valt område sparas löpande i `src/nav/screenMemory.ts`, och minnet raderas så fort man lämnar skärmen för något annat än en karta under den.
- Bör 5: musens hjul zoomar kartan bara med Ctrl nedtryckt (`activationKeys`). Chrome skickar trackpadens nyp som Ctrl+hjul, så nyp zoomar fortfarande medan tvåfingerscroll bläddrar sidan. Knapparna är kvar som huvudväg. Antaget ur biblioteket, inte provat.
- Bör 6: beskrivningar behåller radbrytningar (`white-space: pre-line`). Bör 7: filtyper och enheter ligger i `sv.json`. Bör 8: `useJson` har en cache per besök, så Tillbaka visar listan direkt.
- Städat ur Kan vänta: fyra oanvända strängnycklar borttagna (punkt 10). Kvar till senare: 9 (utkast i produktionsbundlen, hör till steg 4), 11, 12, 13, 14, 15.

## 2026-11-29 – GRIND 3 (steg 2, Fable: GODKÄND MED ÄNDRINGAR)
- Lelle: "gör enligt bedömning". Alla punkter under Måste och Bör genomförs, plus 8, 9 och 16.
- 1: Tillbaka går direkt till startsidan från grenar som har en startknapp (`backPath` i `src/nav/routes.ts`, läser `profile.homeButtons`).
- 2: felmeddelanden har knappen "Försök igen". 3: ett lyckat zoomhämtning döljer bildfelet. 4: Dagens tidsresa skickar `zoom`. 5: `altText()` byter ut tom eller generisk alt-text mot titeln.
- 6: `scripts/deploy.ps1` och README beskriver deployen (vanlig commit, aldrig force).
- 7: `maxEntries` för `bilder` sänkt till 50. Steg 6 ska visa `navigator.storage.persisted()`.
- Fables fråga: `enkel` öppnar externa länkar i samma flik (ny profilflagga `features.externalLinksInNewTab`, standard true, enkel false). Lelle lämnade valet till bedömning, valet är Fables rekommendation.
- Kvar att göra på riktiga enheter: bekräfta i DevTools att cachen `zoom` får status 200 och `bilder` status 0, och att bilder laddas från de riktiga domänerna (punkt 4).

## 2026-11-29 – Steg 2 (tekniska val, ingen GRIND)
- Bildtest på localhost: Stockholmskällans bilder (302 → sklivedata.blob.core.windows.net) saknar CORS-huvud på första hoppet. Med `crossOrigin="anonymous"` blockerades bilden, utan det laddas den (bekräftat av Lelle i webbläsare). Därför laddas miniatyrer utan `crossOrigin` och zoombilderna (github.io, CORS `*`) med.
- Avvikelse från BYGGSEKVENS steg 2: `0` tas inte bort ur `cacheableResponse` för cachen `bilder`, eftersom miniatyrerna måste cachas som opaka svar. Cachen är begränsad till 100 poster (opaka poster räknas som stora i Chromes kvot). Zoombilderna har egen cache `zoom` med bara status 200.
- Jost är självhostad via `@fontsource-variable/jost` i stället för Google Fonts (fungerar offline, ingen extern begäran).
- Deploy: två publika repon, ett per bygge (Lelles val 2026-11-28).
- Dagens tidsresa: tre provberättelser i `content/dagens/`, alla `approved: false`, syns bara i dev tills Lelle godkänner.
- Profilerna fick fältet `description` (manifest och meta description).

## 2026-11-28 – Steg 1b (tekniska val, ingen GRIND)
- Verktyg: Poppler (`pdftoppm`) renderar första sidan av PDF-kartorna till JPG (kvalitet 80, längsta sida 3000 px). `ffmpeg` skalar ned JPG/PNG över 3000 px. JPG som redan är högst 3000 px kopieras orörda, utan omkodning. Inga nya npm-beroenden.
- Resultat: 475 av 476 kartor har zoombild, 440 MB i `data/zoom/` (största filen 4,4 MB). Post 27670 (död huvudfil) hoppas över. Inget misslyckades. 20 bilder är under 1 000 px långsida eftersom originalen är små. Kartan visas då i originalstorlek, utan uppskalning.
- Katalogen sätter `zoom: "<id>.jpg"` på de 475. Basadressen läggs i `src/` i steg 2, när uppladdningsadressen är känd.
- Uppladdat 2026-11-28 efter Lelles godkännande (publik repo): `lellehubo-ux/tidslager-zoom`, 475 JPG, Pages på `https://lellehubo-ux.github.io/tidslager-zoom/<id>.jpg`. Verifierat: HTTP 200 och `Access-Control-Allow-Origin: *`. Basadressen läggs i `src/` i steg 2, och `IMAGE_HOST_PATTERN` i `src/pwa/cacheRules.ts` måste få `lellehubo-ux.github.io` som värd.
- Spårbarhet: steg 1b byggt i `scripts/rendera-kartor.mjs` (kör `npm run render:maps`), 2026-11-28.

## 2026-11-28 – GRIND 2 (steg 1, Fable: GODKÄND MED ÄNDRINGAR)
- Områden: alla områdesnamn tar bestämd form, genitiv och sammansättningar ("Riddarholmen", "Östermalms", "Södermalmstorg"). Kartor: Söder 80, Östermalm 70, Gamla stan 58, City 50. Ersätter punkten om strikta helord längre ned.
- Foton i områdes- och gatufiler får ingen beskrivning i v1. Titel, upphov, institution och länk till posten räcker.
- Hosting: **GitHub Pages med två repon**. Appen i `tidslager`, zoombilderna i en egen repo (`tidslager-zoom`) med Pages, som skickar CORS-huvud så att service workern kan cacha dem. `enkel` får `lellehubo-ux.github.io/...`, inte `*.pages.dev`. Detaljer kvar till steg 1b och 7: `enkel` som egen repo eller under `/enkel/` med `base`, och att Pages på privat repo kräver betalplan. Sajten blir publik även om repot är privat. Privata data ligger aldrig i repot.
- Kartmakarnas rättning väntar till steg 3. Rapporten markerar listan som preliminär och steg 3-testet ska täcka strängarna i Fables punkt 6.
- Lelle lät byggsessionen avgöra Fables övriga punkter. Genomförda: Måste 1 (områden), 2 (flerordiga gatunamn), 3 (`types.ts`: `MapDetail`, `ListItem`, `AreaIndex`, `PagedList`, `fullDead`), Bör 4 (död huvudfil: `fullKind: 'unknown'` och `fullDead`), 5 (Okänt), 7 (testfil läser råfilen i `beforeAll`, verifierat utan råfil), 8 (`zoom` som filnamn, basadress i `src/`) och 9 (filantalet exkl. rapport.txt). Ej gjorda: 6 (steg 3), 10–14 (kan vänta; 11 aliasOf, 12 långa intervall och 13 tom `alt` tas upp i steg 2 och 5).
- Avvikelse mot BYGGSEKVENS: flerordiga gatunamn behåller prefixet (Birger Jarlsgatan, Stora och Lilla Nygatan, S:t blir Sankt). Därför är kontrollen "Bältgatan = 26744 och 33237" ändrad till Bältgatan 26744 och **Lilla Bältgatan 33237**, eftersom källan skriver "Lilla Bältgatan" i post 33237. Vill Lelle ha tillbaka den gamla kontrollen kan `Lilla` tas bort från prefixlistan i `scripts/lib/streets.mjs`.

## 2026-11-27 – Steg 1 (tekniska val, ingen GRIND ännu)
- Gatumatchning tillåter genitiv-s ("Valhallavägens allé"). Utan det blir kontrollsiffrorna 324 och 159 i stället för 326 och 160. Storabältgatan förblir egen gata, Bältgatan ger exakt posterna 26744 och 33237.
- (Ersatt vid GRIND 2, se ovan.) Områdesmönstren var först strikta helord med enstaka stammar.
- Råfilens `huvudfil` är delvis redan procentkodad. `safeUrl` avkodar före kodning så att inget dubbelkodas. Dubbelkodning gav fem falska 404 i första probe-körningen.
- Listfiler (`omraden/*`, `gator/*`) delas i sidor under 400 KB (`<namn>-2.json`, `pages` i första filen). Hårda gränsen 500 KB testas.
- Gator indexeras med minst 5 poster över alla typer. Gatufilerna innehåller bara poster med bild i typerna Karta, Foto, Bildkonst, Ritning.
- Kartmakare: personer och institutioner slås ihop på normaliserat namn ("Bentzer, Alfred" = "Alfred Bentzer (1856-1915)"). Upphov "Okänd" ingår inte. Institutioner med olika stavning ("Stockholms stadsbyggnadskontor" och "Stockholms stads byggnadskontor") slås inte ihop automatiskt, det hör till kureringen i steg 4.
- `public/data` blev 1 207 filer efter GRIND 2, ca 22 MB. Största filen 400 KB.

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
