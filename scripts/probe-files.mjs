// HEAD request against the huvudfil of every map, throttled to 2 requests per second.
// Writes data/kartor-filer.json ({ [id]: { status, bytes, contentType } }). Can be stopped and resumed:
// maps that already have a result are skipped (use --retry-failed to re-check non-200 results).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { safeUrl } from './lib/item.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const rawPath = join(root, 'data/raw/poster.jsonl');
const outPath = join(root, 'data/kartor-filer.json');
const INTERVAL_MS = 500; // max 2 per second
const TIMEOUT_MS = 20000;
const retryFailed = process.argv.includes('--retry-failed');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function head(url) {
  try {
    const response = await fetch(url, { method: 'HEAD', redirect: 'follow', signal: AbortSignal.timeout(TIMEOUT_MS) });
    const length = Number(response.headers.get('content-length'));
    return {
      status: response.status,
      ...(Number.isFinite(length) && length > 0 ? { bytes: length } : {}),
      contentType: response.headers.get('content-type') ?? '',
    };
  } catch (error) {
    return { status: 0, error: error.name === 'TimeoutError' ? 'timeout' : String(error.cause?.code ?? error.message) };
  }
}

async function main() {
  const maps = readFileSync(rawPath, 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line))
    .filter((post) => post.typ === 'Karta');
  const results = existsSync(outPath) ? JSON.parse(readFileSync(outPath, 'utf8')) : {};
  mkdirSync(dirname(outPath), { recursive: true });

  const todo = maps.filter((map) => {
    const done = results[map.id];
    return !done || (retryFailed && done.status !== 200);
  });
  console.log(`${maps.length} maps, ${todo.length} to probe (about ${Math.ceil((todo.length * INTERVAL_MS) / 60000)} min).`);

  let count = 0;
  for (const map of todo) {
    results[map.id] = await head(safeUrl(map.huvudfil));
    count += 1;
    if (count % 25 === 0) {
      writeFileSync(outPath, JSON.stringify(results));
      console.log(`  ${count}/${todo.length}`);
    }
    await sleep(INTERVAL_MS);
  }
  writeFileSync(outPath, JSON.stringify(results));

  const bad = maps.filter((map) => results[map.id]?.status !== 200);
  console.log(`Done. Not OK: ${bad.length}`);
  for (const map of bad) console.log(`  id ${map.id}: ${results[map.id]?.status} ${results[map.id]?.error ?? ''} ${map.huvudfil}`);
}

main().catch((error) => {
  console.error(`probe-files failed: ${error.message}`);
  process.exitCode = 1;
});
