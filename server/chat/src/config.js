// Runtime configuration from environment variables. No secrets have defaults; ANTHROPIC_API_KEY is read by the SDK.

const DEFAULT_ORIGINS = ['https://lellehubo-ux.github.io', 'http://localhost:5173', 'http://localhost:5174'];

function number(value, fallback) {
  const n = Number(value);
  return value !== undefined && value !== '' && Number.isFinite(n) ? n : fallback;
}

function list(value) {
  return (value ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

/** @param {Record<string, string | undefined>} env */
export function loadConfig(env = process.env) {
  return {
    port: number(env.PORT, 8787),
    // Kill switch: anything but the literal "false" keeps the chat on.
    enabled: env.CHAT_ENABLED !== 'false',
    // FAKE mode returns canned answers without calling the API (local testing, never in production).
    fake: env.CHAT_FAKE === 'true',
    model: env.CHAT_MODEL || 'claude-haiku-4-5-20251001',
    // Haiku 4.5 takes the basic web search tool; the _20260209 variant needs Opus/Sonnet 4.6 or later.
    webSearchTool: env.CHAT_WEB_SEARCH_TOOL || 'web_search_20250305',
    webMaxUses: number(env.CHAT_WEB_MAX_USES, 2),
    maxTokens: number(env.CHAT_MAX_TOKENS, 700),
    maxRounds: number(env.CHAT_MAX_ROUNDS, 3),
    accessCodes: list(env.CHAT_ACCESS_CODES),
    monthlyCapSek: number(env.CHAT_MONTHLY_CAP_SEK, 50),
    // Conservative default; set CHAT_USD_TO_SEK to the current rate.
    usdToSek: number(env.CHAT_USD_TO_SEK, 11),
    dailyLimitPerCode: number(env.CHAT_DAILY_LIMIT_PER_CODE, 40),
    dataDir: env.CHAT_DATA_DIR || './data',
    catalogueBaseUrl: env.CATALOGUE_BASE_URL || 'https://lellehubo-ux.github.io/tidslager-app/data/',
    catalogueAreas: list(env.CATALOGUE_AREAS || 'city,gamla-stan,ostermalm,sodermalm'),
    allowedOrigins: DEFAULT_ORIGINS,
  };
}
