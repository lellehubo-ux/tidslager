// HTTP layer: health, status, code check and the streaming chat endpoint.
import express from 'express';
import { codeFromRequest, cors, hashCode, isValidCode } from './access.js';
import { emptyTotals, runChat } from './chat.js';
import { estimateRequestUsd } from './pricing.js';
import { userTurn } from './prompt.js';

const MAX_HISTORY = 10;
const MAX_MESSAGE_CHARS = 2000;

export const MESSAGES = {
  disabled: 'Frågefunktionen är avstängd just nu.',
  code: 'Koden stämmer inte. Kontrollera den och försök igen.',
  budget: 'Månadens utrymme för frågor är slut. Frågefunktionen öppnar igen nästa månad.',
  daily: 'Du har ställt många frågor i dag. Försök igen i morgon.',
  invalid: 'Frågan kunde inte läsas.',
  failed: 'Något gick fel när svaret skulle hämtas. Försök igen om en stund.',
};

/** Validates the client's history: alternating plain-text turns ending with the user's question. */
export function cleanMessages(body) {
  const list = Array.isArray(body?.messages) ? body.messages.slice(-MAX_HISTORY) : [];
  const out = [];
  for (const m of list) {
    if ((m?.role !== 'user' && m?.role !== 'assistant') || typeof m.content !== 'string') return null;
    const content = m.content.trim().slice(0, MAX_MESSAGE_CHARS);
    if (!content) return null;
    out.push({ role: m.role, content });
  }
  while (out.length && out[0].role !== 'user') out.shift();
  if (out.length === 0 || out[out.length - 1].role !== 'user') return null;
  const last = out[out.length - 1];
  out[out.length - 1] = { role: 'user', content: userTurn(last.content, cleanContext(body.context)) };
  return out;
}

function cleanContext(context) {
  if (!context || typeof context !== 'object') return undefined;
  return { id: context.id, title: context.title, tid: context.tid };
}

/** @param {{config: any, budget: any, catalogue: any, client: any}} deps */
export function createApp({ config, budget, catalogue, client }) {
  const app = express();
  app.disable('x-powered-by');
  app.use(cors(config.allowedOrigins));
  app.use(express.json({ limit: '64kb' }));

  app.get('/health', (_req, res) => res.json({ ok: true }));

  app.get('/api/chat/status', (_req, res) => {
    res.json({ enabled: config.enabled, remaining: Number(budget.remainingFraction().toFixed(2)) });
  });

  app.post('/api/chat/verify', (req, res) => {
    if (!isValidCode(codeFromRequest(req), config.accessCodes)) return res.status(401).json({ code: 'code', message: MESSAGES.code });
    return res.status(204).end();
  });

  app.post('/api/chat', async (req, res) => {
    if (!config.enabled) return res.status(503).json({ code: 'disabled', message: MESSAGES.disabled });
    const code = codeFromRequest(req);
    if (!isValidCode(code, config.accessCodes)) return res.status(401).json({ code: 'code', message: MESSAGES.code });
    const messages = cleanMessages(req.body);
    if (!messages) return res.status(400).json({ code: 'invalid', message: MESSAGES.invalid });
    const web = req.body.web === true;

    const historyChars = messages.reduce((n, m) => n + m.content.length, 0);
    const estimateUsd = estimateRequestUsd({ historyChars, web, maxTokens: config.maxTokens, maxRounds: config.maxRounds, webMaxUses: config.webMaxUses });
    const reserved = budget.tryReserve(hashCode(code), estimateUsd);
    if (!reserved.ok) return res.status(429).json({ code: reserved.reason, message: MESSAGES[reserved.reason] });

    res.status(200).set({ 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive' });
    res.flushHeaders();
    const send = (event, data) => {
      if (!res.writableEnded) res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    };

    const totals = emptyTotals();
    let outcome = 'ok';
    try {
      const { stopReason } = await runChat({ client, config, catalogue, messages, web, send, totals });
      if (stopReason === 'refusal') outcome = 'refusal';
      send('done', { stopReason });
    } catch (error) {
      outcome = 'error';
      console.error('Chat failed', error?.status ?? '', error?.message ?? error);
      send('error', { code: 'failed', message: MESSAGES.failed });
    } finally {
      res.end();
      // A failed call may still have been billed in part: never count less than one round's share of the estimate.
      const costUsd = outcome === 'error' ? Math.max(totals.costUsd, estimateUsd / config.maxRounds) : totals.costUsd;
      await budget.settle(reserved.ticket, { ...totals, costUsd, web, outcome });
    }
    return undefined;
  });

  return app;
}
