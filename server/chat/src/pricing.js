// Prices for Claude Haiku 4.5 on the Claude API, in USD.
// Source: Anthropic pricing as listed in the claude-api skill model table (cached 2026-09-25: Haiku 4.5 $1 input /
// $5 output per million tokens) and the web search tool docs (platform.claude.com/docs/en/agents-and-tools/tool-use/
// web-search-tool, read via Context7 2026-12-25: "$10 USD per 1,000 searches", failed searches not billed).
// Cache write (5 min) is 1.25x input and cache read 0.1x input (claude-api skill, prompt caching reference).
// Checked 2026-12-25. If CHAT_MODEL changes to another model, these constants must be updated with it.
export const PRICES_USD = Object.freeze({
  inputPerMTok: 1.0,
  outputPerMTok: 5.0,
  cacheWritePerMTok: 1.25,
  cacheReadPerMTok: 0.1,
  perWebSearch: 10 / 1000,
});

/**
 * Cost in USD of one API response, from its `usage` object.
 * @param {{input_tokens?: number, output_tokens?: number, cache_creation_input_tokens?: number | null,
 *   cache_read_input_tokens?: number | null, server_tool_use?: {web_search_requests?: number} | null}} usage
 */
export function costOfUsage(usage, prices = PRICES_USD) {
  const input = usage.input_tokens ?? 0;
  const output = usage.output_tokens ?? 0;
  const cacheWrite = usage.cache_creation_input_tokens ?? 0;
  const cacheRead = usage.cache_read_input_tokens ?? 0;
  const searches = usage.server_tool_use?.web_search_requests ?? 0;
  return (
    (input * prices.inputPerMTok +
      output * prices.outputPerMTok +
      cacheWrite * prices.cacheWritePerMTok +
      cacheRead * prices.cacheReadPerMTok) /
      1e6 +
    searches * prices.perWebSearch
  );
}

// Search results count as input tokens; a reserve per search keeps the estimate on the safe side.
const WEB_RESULT_TOKENS_PER_SEARCH = 12000;
// Catalogue search results and the system prompt, per round.
const BASE_INPUT_TOKENS_PER_ROUND = 3000;

/**
 * Worst-case cost of one chat request before it is made: every round at full input and max output,
 * plus every allowed web search with its result tokens.
 * @param {{historyChars: number, web: boolean, maxTokens: number, maxRounds: number, webMaxUses: number}} p
 */
export function estimateRequestUsd(p, prices = PRICES_USD) {
  const historyTokens = Math.ceil(p.historyChars / 3);
  const perRoundInput = historyTokens + BASE_INPUT_TOKENS_PER_ROUND;
  let usd = (p.maxRounds * (perRoundInput * prices.inputPerMTok + p.maxTokens * prices.outputPerMTok)) / 1e6;
  if (p.web) {
    usd += p.webMaxUses * (prices.perWebSearch + (WEB_RESULT_TOKENS_PER_SEARCH * prices.inputPerMTok) / 1e6);
  }
  return usd;
}
