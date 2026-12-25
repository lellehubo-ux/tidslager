// One chat turn: stream the model's answer, run catalogue searches it asks for, and collect sources and usage.
import { costOfUsage } from './pricing.js';
import { SYSTEM_BLOCKS, toolsFor } from './prompt.js';
import { withRetry } from './retry.js';

export const emptyTotals = () => ({ inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0, webSearches: 0, costUsd: 0, rounds: 0 });

function addUsage(totals, usage) {
  totals.inputTokens += usage.input_tokens ?? 0;
  totals.outputTokens += usage.output_tokens ?? 0;
  totals.cacheReadTokens += usage.cache_read_input_tokens ?? 0;
  totals.cacheWriteTokens += usage.cache_creation_input_tokens ?? 0;
  totals.webSearches += usage.server_tool_use?.web_search_requests ?? 0;
  totals.costUsd += costOfUsage(usage);
  totals.rounds += 1;
}

/**
 * @param {{client: any, config: any, catalogue: {search: (q: string) => Promise<{results: object[]}>},
 *   messages: Array<{role: string, content: any}>, web: boolean, send: (event: string, data: object) => void,
 *   totals?: ReturnType<typeof emptyTotals>}} p
 * @returns {Promise<{totals: ReturnType<typeof emptyTotals>, stopReason: string}>}
 */
export async function runChat({ client, config, catalogue, messages, web, send, totals = emptyTotals() }) {
  const convo = [...messages];
  const found = new Map(); // catalogue items returned by searches, by id
  const web_ = new Map(); // cited web pages, by url
  let text = '';
  let stopReason = 'end_turn';

  for (let round = 0; round < config.maxRounds; round += 1) {
    const last = round === config.maxRounds - 1;
    const params = {
      model: config.model,
      max_tokens: config.maxTokens,
      system: SYSTEM_BLOCKS,
      tools: toolsFor({ web, webSearchTool: config.webSearchTool, webMaxUses: config.webMaxUses }),
      // The last round must answer with what it has.
      ...(last ? { tool_choice: { type: 'none' } } : {}),
      messages: convo,
    };
    let sentThisRound = false;
    const final = await withRetry(
      async () => {
        const stream = client.messages.stream(params);
        for await (const event of stream) {
          if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
            sentThisRound = true;
            text += event.delta.text;
            send('delta', { text: event.delta.text });
          }
        }
        return stream.finalMessage();
      },
      { canRetry: () => !sentThisRound },
    );
    addUsage(totals, final.usage ?? {});
    collectWebCitations(final.content, web_);
    stopReason = final.stop_reason;

    if (final.stop_reason === 'pause_turn') {
      convo.push({ role: 'assistant', content: final.content });
      continue;
    }
    if (final.stop_reason !== 'tool_use') break;

    convo.push({ role: 'assistant', content: final.content });
    const results = [];
    for (const block of final.content) {
      if (block.type !== 'tool_use') continue;
      results.push(await runTool(block, catalogue, found));
    }
    convo.push({ role: 'user', content: results });
    send('status', { searching: true });
  }

  const cited = new Set([...text.matchAll(/\[k:(\d+)\]/g)].map((m) => Number(m[1])));
  send('sources', {
    catalogue: [...found.values()].filter((item) => cited.has(item.id)),
    web: [...web_.values()].slice(0, 6),
  });
  return { totals, stopReason };
}

async function runTool(block, catalogue, found) {
  const query = typeof block.input?.query === 'string' ? block.input.query.slice(0, 200) : '';
  if (block.name !== 'search_catalogue' || !query) {
    return { type: 'tool_result', tool_use_id: block.id, is_error: true, content: 'Okänt verktyg eller tom sökning.' };
  }
  try {
    const { results, note } = await catalogue.search(query);
    for (const r of results) found.set(r.id, r);
    return { type: 'tool_result', tool_use_id: block.id, content: JSON.stringify(note ? { results, note } : { results }) };
  } catch (error) {
    console.error('Catalogue search failed', error.message);
    return { type: 'tool_result', tool_use_id: block.id, is_error: true, content: 'Katalogen kunde inte nås just nu.' };
  }
}

function collectWebCitations(content, into) {
  for (const block of content ?? []) {
    if (block.type !== 'text' || !Array.isArray(block.citations)) continue;
    for (const c of block.citations) {
      if (c.type === 'web_search_result_location' && typeof c.url === 'string' && /^https?:\/\//.test(c.url)) {
        into.set(c.url, { url: c.url, title: String(c.title ?? c.url).slice(0, 200) });
      }
    }
  }
}
