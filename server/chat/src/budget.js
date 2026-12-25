// Monthly spending cap and per-code daily limit, persisted as JSON on CHAT_DATA_DIR (a Railway volume).
// Stores amounts, counts and hashed access codes only: never message content or personal data.
import { appendFile, mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const monthOf = (d) => d.toISOString().slice(0, 7);
const dayOf = (d) => d.toISOString().slice(0, 10);

function emptyState(now) {
  return { month: monthOf(now), spentUsd: 0, requests: 0, day: dayOf(now), perCode: {} };
}

export class BudgetStore {
  /** @param {{dataDir: string, capUsd: number, dailyLimitPerCode: number, now?: () => Date}} opts */
  constructor({ dataDir, capUsd, dailyLimitPerCode, now = () => new Date() }) {
    this.dataDir = dataDir;
    this.capUsd = capUsd;
    this.dailyLimit = dailyLimitPerCode;
    this.now = now;
    this.state = emptyState(now());
    this.reservedUsd = 0; // in flight, not yet settled; memory only
    this.writes = Promise.resolve();
  }

  get file() {
    return join(this.dataDir, 'budget.json');
  }

  async load() {
    await mkdir(this.dataDir, { recursive: true });
    try {
      const saved = JSON.parse(await readFile(this.file, 'utf8'));
      if (saved && typeof saved.spentUsd === 'number') this.state = { ...emptyState(this.now()), ...saved };
    } catch (error) {
      if (error.code !== 'ENOENT') console.error('budget.json unreadable, starting from zero for safety check', error.message);
    }
    this.rollover();
  }

  // A new month resets the spend; a new day resets the per-code counts.
  rollover() {
    const now = this.now();
    if (this.state.month !== monthOf(now)) this.state = emptyState(now);
    if (this.state.day !== dayOf(now)) this.state = { ...this.state, day: dayOf(now), perCode: {} };
  }

  remainingFraction() {
    this.rollover();
    if (this.capUsd <= 0) return 0;
    return Math.max(0, Math.min(1, 1 - (this.state.spentUsd + this.reservedUsd) / this.capUsd));
  }

  /**
   * Reserves the worst-case estimate before a call. Refuses when the cap or the code's daily limit would be passed.
   * @returns {{ok: true, ticket: {estimateUsd: number}} | {ok: false, reason: 'budget' | 'daily'}}
   */
  tryReserve(codeHash, estimateUsd) {
    this.rollover();
    const used = this.state.perCode[codeHash] ?? 0;
    if (used >= this.dailyLimit) return { ok: false, reason: 'daily' };
    if (this.state.spentUsd + this.reservedUsd + estimateUsd > this.capUsd) return { ok: false, reason: 'budget' };
    this.state.perCode[codeHash] = used + 1;
    this.reservedUsd += estimateUsd;
    return { ok: true, ticket: { estimateUsd } };
  }

  /**
   * Replaces the reservation with the actual cost and writes the state and one usage log line.
   * @param {{estimateUsd: number}} ticket
   * @param {{costUsd: number, inputTokens: number, outputTokens: number, cacheReadTokens: number,
   *   cacheWriteTokens: number, webSearches: number, rounds: number, web: boolean, outcome: string}} usage
   */
  async settle(ticket, usage) {
    this.reservedUsd = Math.max(0, this.reservedUsd - ticket.estimateUsd);
    this.rollover();
    this.state.spentUsd += usage.costUsd;
    this.state.requests += 1;
    const line = { ts: this.now().toISOString(), ...usage, costUsd: Number(usage.costUsd.toFixed(6)) };
    const snapshot = JSON.stringify(this.state, null, 2);
    const logFile = join(this.dataDir, `usage-${this.state.month}.jsonl`);
    this.writes = this.writes
      .then(async () => {
        const tmp = `${this.file}.tmp`;
        await writeFile(tmp, snapshot);
        await rename(tmp, this.file);
        await appendFile(logFile, `${JSON.stringify(line)}\n`);
      })
      .catch((error) => console.error('Could not write budget state', error.message));
    return this.writes;
  }
}
