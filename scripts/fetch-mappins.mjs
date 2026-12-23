// One-off fetch of Stockholmskällan's map pins for every map with pa_karta (GRIND 7, question 3, 2026-12-23).
// One request per second. Writes data/kartpunkter.json ({ [id]: { status, pins: [{ lat, lon }] } }) and can be
// stopped and resumed: maps that already have a result are skipped (--retry-failed re-checks non-200 results).
// The pins are editorial geotags, not surveyed positions: shown as "ungefär här", never as a map's extent.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { swerefToWgs84 } from './lib/sweref.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const rawPath = join(root, 'data/raw/poster.jsonl');
const outPath = join(root, 'data/kartpunkter.json');
const INTERVAL_MS = 1000;
const TIMEOUT_MS = 20000;
const USER_AGENT = 'tidslager-build (github.com/lellehubo-ux/tidslager)';
const retryFailed = process.argv.includes('--retry-failed');

// The site stores {X:1234, Y:1234} as an empty placeholder; anything outside greater Stockholm is not a real pin.
const STOCKHOLM = { minN: 6_540_000, maxN: 6_620_000, minE: 110_000, maxE: 200_000 };

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Real pins only, converted to WGS84 and rounded to 6 decimals (about 0.1 m), duplicates removed. */
export function toPins(coordinates) {
  const seen = new Set();
  const pins = [];
  for (const { X: northing, Y: easting } of coordinates ?? []) {
    if (!(northing >= STOCKHOLM.minN && northing <= STOCKHOLM.maxN && easting >= STOCKHOLM.minE && easting <= STOCKHOLM.maxE)) {
      continue;
    }
    const { lat, lon } = swerefToWgs84(northing, easting);
    const pin = { lat: Number(lat.toFixed(6)), lon: Number(lon.toFixed(6)) };
    const key = `${pin.lat},${pin.lon}`;
    if (!seen.has(key)) {
      seen.add(key);
      pins.push(pin);
    }
  }
  return pins;
}

async function fetchPins(id) {
  try {
    const response = await fetch(`https://stockholmskallan.stockholm.se/map/getmappin/?postId=${id}`, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) return { status: response.status, pins: [] };
    const body = await response.json();
    return { status: 200, pins: toPins(body.Coordinates) };
  } catch (error) {
    return { status: 0, pins: [], error: error.name === 'TimeoutError' ? 'timeout' : error.name };
  }
}

async function main() {
  const maps = readFileSync(rawPath, 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line))
    .filter((post) => post.typ === 'Karta' && post.pa_karta);
  const results = existsSync(outPath) ? JSON.parse(readFileSync(outPath, 'utf8')) : {};
  const todo = maps.filter((map) => {
    const done = results[map.id];
    return !done || (retryFailed && done.status !== 200);
  });
  console.log(`${maps.length} maps with pa_karta, ${todo.length} to fetch (about ${Math.ceil((todo.length * INTERVAL_MS) / 60000)} min).`);

  let count = 0;
  for (const map of todo) {
    results[map.id] = await fetchPins(map.id);
    count += 1;
    if (count % 25 === 0) {
      writeFileSync(outPath, JSON.stringify(results));
      console.log(`  ${count}/${todo.length}`);
    }
    await sleep(INTERVAL_MS);
  }
  writeFileSync(outPath, JSON.stringify(results));

  const failed = maps.filter((map) => results[map.id]?.status !== 200);
  const empty = maps.filter((map) => results[map.id]?.status === 200 && results[map.id].pins.length === 0);
  console.log(`Done. Failed: ${failed.length}. No real pin: ${empty.length}.`);
  for (const map of failed) console.log(`  id ${map.id}: ${results[map.id]?.status} ${results[map.id]?.error ?? ''}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((error) => {
    console.error(`fetch-mappins failed: ${error.name}`);
    process.exitCode = 1;
  });
}
