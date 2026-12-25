import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createApp } from '../src/app.js';
import { BudgetStore } from '../src/budget.js';
import { loadConfig } from '../src/config.js';

const usage = { input_tokens: 2000, output_tokens: 100, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 };

// Mocked Anthropic client: replays scripted rounds and records the params it was called with.
function mockClient(rounds) {
  const calls = [];
  return {
    calls,
    messages: {
      stream(params) {
        calls.push(structuredClone(params));
        const round = rounds.shift();
        if (round instanceof Error) throw round;
        return {
          async *[Symbol.asyncIterator]() {
            for (const text of round.chunks ?? []) yield { type: 'content_block_delta', delta: { type: 'text_delta', text } };
          },
          finalMessage: async () => round.message,
        };
      },
    },
  };
}

const catalogue = {
  search: async () => ({ results: [{ id: 92, title: 'Plan af Stockholm', tid: '1802', appPath: '/arkivet/kartboken/92' }, { id: 7, title: 'Ej citerad', tid: '1900' }] }),
};

async function start({ rounds = [], env = {}, capUsd } = {}) {
  const config = { ...loadConfig({ CHAT_ACCESS_CODES: 'hemlig', ...env }) };
  const dataDir = await mkdtemp(join(tmpdir(), 'chat-app-'));
  const budget = new BudgetStore({ dataDir, capUsd: capUsd ?? config.monthlyCapSek / config.usdToSek, dailyLimitPerCode: 5 });
  await budget.load();
  const client = mockClient(rounds);
  const server = createApp({ config, budget, catalogue, client }).listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  return { base, client, budget, close: () => new Promise((resolve) => server.close(resolve)) };
}

const ask = (base, { code = 'hemlig', body, origin } = {}) =>
  fetch(`${base}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${code}`, ...(origin ? { Origin: origin } : {}) },
    body: JSON.stringify(body ?? { messages: [{ role: 'user', content: 'Kartor från 1800-talet?' }], web: false }),
  });

test('CORS headers only for the allowlisted origins', async () => {
  const s = await start();
  try {
    for (const origin of ['https://lellehubo-ux.github.io', 'http://localhost:5173', 'http://localhost:5174']) {
      const res = await fetch(`${s.base}/api/chat/status`, { headers: { Origin: origin } });
      assert.equal(res.headers.get('access-control-allow-origin'), origin);
    }
    const evil = await fetch(`${s.base}/api/chat/status`, { headers: { Origin: 'https://evil.example' } });
    assert.equal(evil.headers.get('access-control-allow-origin'), null);
    const preflight = await fetch(`${s.base}/api/chat`, { method: 'OPTIONS', headers: { Origin: 'https://evil.example' } });
    assert.equal(preflight.status, 403);
  } finally {
    await s.close();
  }
});

test('wrong code is refused before any model call', async () => {
  const s = await start();
  try {
    const res = await ask(s.base, { code: 'fel' });
    assert.equal(res.status, 401);
    assert.equal((await res.json()).code, 'code');
    assert.equal(s.client.calls.length, 0);
  } finally {
    await s.close();
  }
});

test('kill switch and budget cap refuse with a Swedish message', async () => {
  const off = await start({ env: { CHAT_ENABLED: 'false' } });
  try {
    assert.equal((await ask(off.base)).status, 503);
    assert.deepEqual(await (await fetch(`${off.base}/api/chat/status`)).json(), { enabled: false, remaining: 1 });
  } finally {
    await off.close();
  }
  const broke = await start({ capUsd: 0.001 });
  try {
    const res = await ask(broke.base);
    assert.equal(res.status, 429);
    const body = await res.json();
    assert.equal(body.code, 'budget');
    assert.match(body.message, /Månadens utrymme/);
    assert.equal(broke.client.calls.length, 0);
  } finally {
    await broke.close();
  }
});

test('streams the answer, runs the catalogue tool, cites only used items and settles the cost', async () => {
  const overloaded = Object.assign(new Error('overloaded'), { status: 529 });
  const rounds = [
    overloaded,
    { message: { content: [{ type: 'tool_use', id: 't1', name: 'search_catalogue', input: { query: '1800-talet' } }], stop_reason: 'tool_use', usage } },
    { chunks: ['Ur Stockholmskällan\n', 'Plan af Stockholm [k:92].'], message: { content: [{ type: 'text', text: 'x' }], stop_reason: 'end_turn', usage } },
  ];
  const s = await start({ rounds });
  try {
    const res = await ask(s.base, { body: { messages: [{ role: 'user', content: 'Kartor?' }], web: false, context: { id: 92, title: 'Plan', tid: '1802', secret: 'x' } } });
    assert.equal(res.headers.get('content-type'), 'text/event-stream; charset=utf-8');
    const text = await res.text();
    assert.match(text, /event: delta\ndata: {"text":"Ur Stockholmskällan\\n"}/);
    const sources = JSON.parse(/event: sources\ndata: (.*)\n/.exec(text)[1]);
    assert.deepEqual(sources.catalogue.map((c) => c.id), [92]);
    assert.match(text, /event: done/);
    // One retry after 529, then two rounds. No web tool, system and tools cached, context line without extra fields.
    assert.equal(s.client.calls.length, 3);
    const first = s.client.calls[0];
    assert.deepEqual(first.tools.map((t) => t.name), ['search_catalogue']);
    assert.deepEqual(first.system[0].cache_control, { type: 'ephemeral' });
    assert.match(first.messages[0].content, /^Användaren tittar på posten "Plan" \(1802\), id 92\./);
    assert.doesNotMatch(JSON.stringify(first.messages), /secret/);
    assert.equal(s.client.calls[2].messages.at(-1).content[0].type, 'tool_result');
    await new Promise((resolve) => setTimeout(resolve, 50));
    assert.ok(s.budget.state.spentUsd > 0);
    assert.equal(s.budget.reservedUsd, 0);
  } finally {
    await s.close();
  }
});

test('web search is added with a small max_uses only when asked for', async () => {
  const rounds = [{ chunks: ['Hej'], message: { content: [{ type: 'text', text: 'Hej', citations: [{ type: 'web_search_result_location', url: 'https://sv.wikipedia.org/wiki/Stockholm', title: 'Stockholm' }] }], stop_reason: 'end_turn', usage: { ...usage, server_tool_use: { web_search_requests: 1 } } } }];
  const s = await start({ rounds });
  try {
    const text = await (await ask(s.base, { body: { messages: [{ role: 'user', content: 'Stockholm?' }], web: true } })).text();
    const web = s.client.calls[0].tools.find((t) => t.name === 'web_search');
    assert.equal(web.type, 'web_search_20250305');
    assert.equal(web.max_uses, 2);
    const sources = JSON.parse(/event: sources\ndata: (.*)\n/.exec(text)[1]);
    assert.deepEqual(sources.web, [{ url: 'https://sv.wikipedia.org/wiki/Stockholm', title: 'Stockholm' }]);
  } finally {
    await s.close();
  }
});
