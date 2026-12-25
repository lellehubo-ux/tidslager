# Tidslager – frågetjänsten (server/chat)

En liten Node/Express-tjänst som tar emot frågor från appens Fråga-skärm, söker i Tidslagers publika katalog
(och på webben om användaren slår på det) och strömmar tillbaka ett kort svar med källor. Modell: Claude Haiku 4.5.

Tjänsten drar inga slutsatser: svaren får bara bygga på sökresultaten, och varje uppgift visas med sin källa.

## Slutpunkter

| Metod | Väg | Vad |
|---|---|---|
| GET | `/health` | `{ ok: true }` för Railways hälsokontroll |
| GET | `/api/chat/status` | `{ enabled, remaining }`, där `remaining` är kvarvarande andel av månadens tak (0–1), inga belopp |
| POST | `/api/chat/verify` | Kontrollerar koden i `Authorization: Bearer <kod>`, 204 eller 401 |
| POST | `/api/chat` | Body `{ messages, context?, web }`. Svarar med SSE: `delta`, `status`, `sources`, `done` eller `error` |

## Miljövariabler (Railway → Variables)

| Namn | Krävs | Standard | Vad |
|---|---|---|---|
| `ANTHROPIC_API_KEY` | ja | – | API-nyckeln. Värdet hämtas ur valvet (`TIDSLAGER_ANTHROPIC_API_KEY`) och läggs bara här |
| `CHAT_ACCESS_CODES` | ja | – | Koder som låser upp chatten, kommaseparerade |
| `CHAT_DATA_DIR` | ja på Railway | `./data` | Sökväg till volymen, t.ex. `/data` |
| `CHAT_USD_TO_SEK` | rekommenderas | `11` | Växelkurs för taket |
| `CHAT_MONTHLY_CAP_SEK` | nej | `50` | Hårt tak per kalendermånad (UTC) |
| `CHAT_ENABLED` | nej | `true` | Nödstopp: `false` stänger av all frågetrafik |
| `CHAT_DAILY_LIMIT_PER_CODE` | nej | `40` | Frågor per kod och dygn |
| `CHAT_MODEL` | nej | `claude-haiku-4-5-20251001` | Byts modell måste priserna i `src/pricing.js` bytas också |
| `CHAT_WEB_SEARCH_TOOL` | nej | `web_search_20250305` | Webbsökningsverktyget som Haiku 4.5 stöder |
| `CHAT_WEB_MAX_USES` | nej | `2` | Högst antal webbsökningar per fråga |
| `CHAT_MAX_TOKENS` | nej | `700` | Svarslängd per anrop |
| `CHAT_MAX_ROUNDS` | nej | `3` | Högst antal modellanrop per fråga (sök, svara) |
| `CATALOGUE_BASE_URL` | nej | `https://lellehubo-ux.github.io/tidslager-app/data/` | Var katalogen hämtas |
| `CATALOGUE_AREAS` | nej | `city,gamla-stan,ostermalm,sodermalm` | Områden som söks |
| `CHAT_FAKE` | nej | `false` | `true` ger färdiga testsvar utan API-anrop. Aldrig i produktion |
| `PORT` | sätts av Railway | `8787` | |

CORS är låst till `https://lellehubo-ux.github.io`, `http://localhost:5173` och `http://localhost:5174`.

## Railway

1. Ny tjänst från GitHub-repot, **Root Directory** `server/chat`. Start: `npm start` (Node 20 eller senare).
2. Lägg till en **volym** monterad på `/data` och sätt `CHAT_DATA_DIR=/data`. Där ligger `budget.json` (månadens
   förbrukning) och `usage-ÅÅÅÅ-MM.jsonl` (en rad per fråga: tid, tokens, sökningar, kostnad; aldrig frågetexten).
   Utan volym nollställs förbrukningen vid varje omstart och taket håller inte.
3. Sätt variablerna ovan. Health check path: `/health`.
4. Generera en publik domän och skriv in den i appens `profiles/standard.json` som `"chatEndpoint": "https://…"`.

## Budget

Före varje fråga reserveras en uppskattning av värsta fallet (alla rundor med full längd, alla tillåtna webbsökningar).
Ryms den inte under taket nekas frågan med ett vänligt meddelande. Efter svaret ersätts reservationen med den faktiska
kostnaden ur `usage` (input, cachad input, output, antal webbsökningar). Priser och källa: `src/pricing.js`.

## Lokalt (PowerShell)

```powershell
cd server\chat
npm install
npm test
$env:CHAT_FAKE = "true"; $env:CHAT_ACCESS_CODES = "test"; npm start
```

I appens dev-server pekar du ut tjänsten utan att ändra profilen, i webbläsarens konsol:
`localStorage.setItem('tidslager.chat.devEndpoint', 'http://localhost:8787')` (fungerar bara i dev).
