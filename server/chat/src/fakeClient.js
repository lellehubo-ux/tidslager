// FAKE mode (CHAT_FAKE=true): canned answers with the same stream shape as the SDK, without calling the API.
// Round 1 asks for a catalogue search with the question; round 2 presents the first hits. For local UI tests only.

function streamOf(message, chunks) {
  const events = chunks.map((text) => ({ type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text } }));
  return {
    async *[Symbol.asyncIterator]() {
      for (const event of events) {
        await new Promise((resolve) => setTimeout(resolve, 40));
        yield event;
      }
    },
    finalMessage: async () => message,
  };
}

const usage = (input, output, searches = 0) => ({
  input_tokens: input,
  output_tokens: output,
  cache_creation_input_tokens: 0,
  cache_read_input_tokens: 0,
  server_tool_use: { web_search_requests: searches },
});

export function createFakeClient() {
  return {
    messages: {
      stream(params) {
        const lastTurn = params.messages[params.messages.length - 1];
        const toolResult = Array.isArray(lastTurn.content) ? lastTurn.content.find((b) => b.type === 'tool_result') : null;
        if (!toolResult) {
          const question = typeof lastTurn.content === 'string' ? lastTurn.content.split('\n').pop() : 'Stockholm';
          const content = [{ type: 'tool_use', id: 'toolu_fake_1', name: 'search_catalogue', input: { query: question } }];
          return streamOf({ role: 'assistant', content, stop_reason: 'tool_use', usage: usage(1200, 40) }, []);
        }
        const { results = [] } = JSON.parse(toolResult.content || '{}');
        const web = params.tools.some((t) => t.name === 'web_search');
        const lines = results.length
          ? ['Ur Stockholmskällan\n', ...results.slice(0, 3).map((r) => `${r.title} (${r.tid}), av ${r.creator} [k:${r.id}].\n`)]
          : ['Jag hittade inga poster i katalogen för den frågan.\n'];
        if (web) lines.push('\nFrån webben\nTestläge: ingen riktig webbsökning gjordes.\n');
        lines.push('\n[[FÖRSLAG]]\n- Vilka kartor finns från 1700-talet?\n- Visa bilder från Drottninggatan\n');
        const message = { role: 'assistant', content: [{ type: 'text', text: lines.join('') }], stop_reason: 'end_turn', usage: usage(2500, 180, web ? 1 : 0) };
        return streamOf(message, lines);
      },
    },
  };
}
