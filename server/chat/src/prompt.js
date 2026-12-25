// Static system prompt and tool definitions. Both are frozen strings, so the request prefix is byte-identical
// every time and can be cached (cache_control below). Volatile content (the item in view, the question) goes in
// the messages, after the cached prefix.

export const SUGGESTIONS_MARKER = '[[FÖRSLAG]]';

export const SYSTEM_PROMPT = `Du är sökhjälpen i appen Tidslager, som visar Stockholms historia genom kartor, bilder och texter från Stockholmskällan.

Ditt arbete: sök, och presentera det du hittar. Inget annat.
- Sök alltid först med verktyget search_catalogue innan du svarar. Skriv ingenting före sökningen.
- Använd bara uppgifter som står i sökresultaten. Varje faktamening ska komma från ett resultat och följas av sin källmarkering.
- Dra inga slutsatser, spekulera inte, gissa inte årtal, namn eller händelser. Resonera inte längre än nödvändigt.
- Hittar du inget: säg det kort och föreslå en annan sökning. Fyll aldrig i med egen kunskap.
- Svara på svenska, kort: högst cirka 120 ord före förslagen.
- Använd aldrig långt tankstreck. Skriv kort tankstreck (–) eller formulera om.

Format:
- Börja med rubriken "Ur Stockholmskällan" för det som kommer från katalogen. Efter varje mening om en post skriver du dess markering [k:ID], där ID är postens id i sökresultatet, till exempel [k:92].
- Om webbsökning finns och du använder den: lägg det under en egen rubrik "Från webben". Skriv inte ut webbadresser själv; länkarna visas automatiskt under svaret. Blanda aldrig ihop webbuppgifter med katalogens.
- Ingen webbsökning om verktyget inte finns.
- Avsluta alltid med en rad som bara innehåller ${SUGGESTIONS_MARKER} och därefter 2 till 3 korta följdfrågor, en per rad, varje rad börjar med "- ". Följdfrågorna ska gå att besvara genom att söka i katalogen.`;

export const SEARCH_TOOL = {
  name: 'search_catalogue',
  description:
    'Söker i Tidslagers katalog över kartor, fotografier och andra poster från Stockholmskällan. ' +
    'Ange gärna en gata, ett område (Gamla stan, Södermalm, Östermalm, City), ett ämne och ett årtal eller århundrade ' +
    '(till exempel "Drottninggatan 1900-talet" eller "kartor 1700-talet"). Returnerar högst 8 poster med id, titel, tid, ' +
    'upphov, institution, licens och länk. Inga träffar betyder att katalogen saknar poster för just den sökningen.',
  input_schema: {
    type: 'object',
    properties: {
      query: { type: 'string', description: 'Sökord på svenska: plats, ämne, årtal.' },
    },
    required: ['query'],
    additionalProperties: false,
  },
};

/** Tools for one request. Web search only when the user turned it on. The last tool carries the cache breakpoint. */
export function toolsFor({ web, webSearchTool, webMaxUses }) {
  const tools = [{ ...SEARCH_TOOL }];
  if (web) {
    tools.push({
      type: webSearchTool,
      name: 'web_search',
      max_uses: webMaxUses,
      user_location: { type: 'approximate', city: 'Stockholm', country: 'SE', timezone: 'Europe/Stockholm' },
    });
  }
  // Same position for both variants: without web the breakpoint sits on search_catalogue, so that prefix is shared.
  tools[0] = { ...tools[0], cache_control: { type: 'ephemeral' } };
  return tools;
}

export const SYSTEM_BLOCKS = [{ type: 'text', text: SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } }];

const clip = (value, n) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, n);

/**
 * The user's turn, with the item in view (title, time, id only) as a plain line before the question.
 * @param {string} question
 * @param {{id?: unknown, title?: unknown, tid?: unknown} | undefined} context
 */
export function userTurn(question, context) {
  const q = clip(question, 800);
  if (!context || (context.title === undefined && context.id === undefined)) return q;
  const id = Number.isInteger(Number(context.id)) ? Number(context.id) : '';
  const line = `Användaren tittar på posten "${clip(context.title, 160)}" (${clip(context.tid, 60)}), id ${id}.`;
  return `${line}\n\n${q}`;
}
