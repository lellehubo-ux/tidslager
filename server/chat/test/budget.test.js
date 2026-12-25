import assert from 'node:assert/strict';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { BudgetStore } from '../src/budget.js';
import { costOfUsage, estimateRequestUsd } from '../src/pricing.js';

const usage = { input_tokens: 1000, output_tokens: 1000, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 };

test('cost of usage uses Haiku 4.5 prices and $10 per 1000 searches', () => {
  // 1000 input at $1/MTok + 1000 output at $5/MTok = 0.006
  assert.equal(Number(costOfUsage(usage).toFixed(6)), 0.006);
  assert.equal(Number(costOfUsage({ ...usage, server_tool_use: { web_search_requests: 2 } }).toFixed(6)), 0.026);
  assert.equal(Number(costOfUsage({ cache_read_input_tokens: 10000, cache_creation_input_tokens: 1000 }).toFixed(6)), 0.00225);
});

test('the estimate is higher with web search', () => {
  const base = { historyChars: 300, maxTokens: 700, maxRounds: 3, webMaxUses: 2 };
  assert.ok(estimateRequestUsd({ ...base, web: true }) > estimateRequestUsd({ ...base, web: false }) + 0.02);
});

async function store(opts = {}) {
  const dataDir = opts.dataDir ?? (await mkdtemp(join(tmpdir(), 'chat-budget-')));
  const s = new BudgetStore({ capUsd: 1, dailyLimitPerCode: 3, ...opts, dataDir });
  await s.load();
  return s;
}

const settled = { costUsd: 0.04, inputTokens: 10, outputTokens: 5, cacheReadTokens: 0, cacheWriteTokens: 0, webSearches: 0, rounds: 2, web: false, outcome: 'ok' };

test('reserve, settle and persist the month spend and a usage line without content', async () => {
  const s = await store();
  const r = s.tryReserve('abc', 0.1);
  assert.equal(r.ok, true);
  await s.settle(r.ticket, settled);
  assert.equal(s.reservedUsd, 0);
  const saved = JSON.parse(await readFile(join(s.dataDir, 'budget.json'), 'utf8'));
  assert.equal(saved.spentUsd, 0.04);
  const log = await readFile(join(s.dataDir, `usage-${saved.month}.jsonl`), 'utf8');
  const line = JSON.parse(log.trim());
  assert.deepEqual(Object.keys(line).sort(), [
    'cacheReadTokens', 'cacheWriteTokens', 'costUsd', 'inputTokens', 'outcome', 'outputTokens', 'rounds', 'ts', 'web', 'webSearches',
  ]);
  const reloaded = await store({ dataDir: s.dataDir });
  assert.equal(reloaded.state.spentUsd, 0.04);
});

test('refuses when the estimate would pass the cap, counting reservations in flight', async () => {
  const s = await store();
  assert.equal(s.tryReserve('a', 0.6).ok, true);
  assert.deepEqual(s.tryReserve('b', 0.5), { ok: false, reason: 'budget' });
  assert.equal(s.tryReserve('b', 0.3).ok, true);
  assert.ok(s.remainingFraction() < 0.11);
});

test('refuses a code over its daily limit and resets the next day and month', async () => {
  let now = new Date('2026-12-25T10:00:00Z');
  const s = await store({ now: () => now });
  for (let i = 0; i < 3; i += 1) assert.equal(s.tryReserve('a', 0.01).ok, true);
  assert.deepEqual(s.tryReserve('a', 0.01), { ok: false, reason: 'daily' });
  assert.equal(s.tryReserve('b', 0.01).ok, true);
  now = new Date('2026-12-26T10:00:00Z');
  assert.equal(s.tryReserve('a', 0.01).ok, true);
  s.state.spentUsd = 0.99;
  now = new Date('2027-01-01T00:00:01Z');
  assert.equal(s.tryReserve('a', 0.5).ok, true);
  assert.equal(s.state.month, '2027-01');
});
