// Entry point: reads the environment, loads the budget state and starts the server.
import Anthropic from '@anthropic-ai/sdk';
import { createApp } from './app.js';
import { BudgetStore } from './budget.js';
import { Catalogue, httpFetcher } from './catalogue.js';
import { loadConfig } from './config.js';
import { createFakeClient } from './fakeClient.js';

const config = loadConfig();

if (!config.fake && !process.env.ANTHROPIC_API_KEY) {
  console.error('ANTHROPIC_API_KEY is not set. Set it in Railway variables, or run with CHAT_FAKE=true locally.');
  process.exit(1);
}
if (config.accessCodes.length === 0) console.warn('CHAT_ACCESS_CODES is empty: every chat request will be refused.');

const budget = new BudgetStore({
  dataDir: config.dataDir,
  capUsd: config.monthlyCapSek / config.usdToSek,
  dailyLimitPerCode: config.dailyLimitPerCode,
});
await budget.load();

const catalogue = new Catalogue({ fetchJson: httpFetcher(config.catalogueBaseUrl), areas: config.catalogueAreas });
// maxRetries 0: retries are done by retry.js with its own cap, so they are not doubled.
const client = config.fake ? createFakeClient() : new Anthropic({ maxRetries: 0, timeout: 60_000 });

createApp({ config, budget, catalogue, client }).listen(config.port, () => {
  console.log(
    `Tidslager chat on port ${config.port} (${config.fake ? 'FAKE' : config.model}), ` +
      `enabled=${config.enabled}, cap ${config.monthlyCapSek} SEK, remaining ${(budget.remainingFraction() * 100).toFixed(0)} %`,
  );
});
