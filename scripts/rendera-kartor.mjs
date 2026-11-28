// Renders a ~3000 px long-side JPG zoom image for every map (SPEC §5, GRIND 0 option B).
// Runs on Lelle's computer. Downloads each huvudfil throttled to 1 per second, renders PDF first
// pages with Poppler (pdftoppm) and scales JPG/PNG with ffmpeg. Output: data/zoom/<id>.jpg (gitignored).
// Can be stopped and resumed: finished files are skipped. Maps with a dead main file are skipped.
// Usage: npm run render:maps [-- --limit 10]
import { execFile } from 'node:child_process';
import { createWriteStream, existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { open } from 'node:fs/promises';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { safeUrl } from './lib/item.mjs';

const run = promisify(execFile);
const root = fileURLToPath(new URL('..', import.meta.url));
const rawPath = join(root, 'data/raw/poster.jsonl');
const probePath = join(root, 'data/kartor-filer.json');
const zoomDir = join(root, 'data/zoom');
const tmpDir = join(zoomDir, '.tmp');
const LONG_SIDE = 3000;
const JPEG_QUALITY = 80;
const INTERVAL_MS = 1000; // one request per second, like hamta.mjs
const RETRIES = 3;
const limitArg = process.argv.indexOf('--limit');
const limit = limitArg > -1 ? Number(process.argv[limitArg + 1]) : Infinity;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const sizeMb = (bytes) => (bytes / 1024 / 1024).toFixed(1);

async function requireTool(name, args) {
  try {
    await run(name, args);
  } catch {
    throw new Error(`${name} was not found on PATH. Install it first (Poppler for pdftoppm, FFmpeg for ffmpeg/ffprobe).`);
  }
}

async function download(url, target) {
  let lastError;
  for (let attempt = 1; attempt <= RETRIES; attempt += 1) {
    try {
      const response = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(180000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      await pipeline(Readable.fromWeb(response.body), createWriteStream(target));
      return;
    } catch (error) {
      lastError = error;
      await sleep(attempt * 3000);
    }
  }
  throw new Error(`download failed: ${lastError.message}`);
}

async function isPdf(path) {
  const handle = await open(path, 'r');
  try {
    const { buffer } = await handle.read(Buffer.alloc(5), 0, 5, 0);
    return buffer.toString('latin1') === '%PDF-';
  } finally {
    await handle.close();
  }
}

async function renderPdf(source, outPath) {
  const base = outPath.replace(/\.jpg$/, '');
  await run('pdftoppm', ['-jpeg', '-jpegopt', `quality=${JPEG_QUALITY}`, '-scale-to', String(LONG_SIDE), '-f', '1', '-l', '1', '-singlefile', source, base], {
    maxBuffer: 10 * 1024 * 1024,
  });
}

async function renderImage(source, outPath) {
  const { stdout } = await run('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,codec_name', '-of', 'csv=p=0', source]);
  const [codec, width, height] = stdout.trim().split(',');
  if (codec === 'mjpeg' && Number(width) <= LONG_SIDE && Number(height) <= LONG_SIDE) {
    // Already a small enough JPEG: keep the original bytes, no generation loss.
    const { copyFileSync } = await import('node:fs');
    copyFileSync(source, outPath);
    return;
  }
  const scale = `scale='if(gt(iw,ih),min(${LONG_SIDE},iw),-2)':'if(gt(iw,ih),-2,min(${LONG_SIDE},ih))'`;
  await run('ffmpeg', ['-v', 'error', '-y', '-i', source, '-vf', scale, '-frames:v', '1', '-q:v', '4', outPath], { maxBuffer: 10 * 1024 * 1024 });
}

async function processMap(map) {
  const finalPath = join(zoomDir, `${map.id}.jpg`);
  const source = join(tmpDir, `${map.id}.src`);
  const partial = join(tmpDir, `${map.id}.jpg`);
  try {
    await download(safeUrl(map.huvudfil), source);
    if (await isPdf(source)) await renderPdf(source, partial);
    else await renderImage(source, partial);
    if (!existsSync(partial) || statSync(partial).size === 0) throw new Error('no output file');
    renameSync(partial, finalPath);
    return { ok: true, bytes: statSync(finalPath).size };
  } finally {
    rmSync(source, { force: true });
    rmSync(partial, { force: true });
  }
}

async function main() {
  await requireTool('pdftoppm', ['-v']);
  await requireTool('ffmpeg', ['-version']);
  await requireTool('ffprobe', ['-version']);
  mkdirSync(tmpDir, { recursive: true });

  const probe = existsSync(probePath) ? JSON.parse(readFileSync(probePath, 'utf8')) : {};
  const maps = readFileSync(rawPath, 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line))
    .filter((post) => post.typ === 'Karta');
  const dead = maps.filter((map) => probe[map.id] && probe[map.id].status !== 200);
  const live = maps.filter((map) => !dead.includes(map));
  const todo = live.filter((map) => !(existsSync(join(zoomDir, `${map.id}.jpg`)) && statSync(join(zoomDir, `${map.id}.jpg`)).size > 0)).slice(0, limit);
  console.log(`${maps.length} maps, ${dead.length} with dead main file (skipped), ${todo.length} to render.`);

  const failed = [];
  let done = 0;
  for (const map of todo) {
    const started = Date.now();
    try {
      const { bytes } = await processMap(map);
      done += 1;
      console.log(`  [${done}/${todo.length}] ${map.id} ${sizeMb(bytes)} MB`);
    } catch (error) {
      failed.push({ id: map.id, url: map.huvudfil, error: String(error.message).slice(0, 200) });
      console.log(`  FAILED ${map.id}: ${String(error.message).slice(0, 120)}`);
    }
    await sleep(Math.max(0, INTERVAL_MS - (Date.now() - started)));
  }

  const files = live.map((map) => join(zoomDir, `${map.id}.jpg`)).filter((path) => existsSync(path));
  const totalBytes = files.reduce((sum, path) => sum + statSync(path).size, 0);
  const summary = {
    maps: maps.length,
    deadMainFile: dead.map((map) => map.id),
    rendered: files.length,
    missing: live.length - files.length,
    totalMb: Number(sizeMb(totalBytes)),
    failedThisRun: failed,
  };
  writeFileSync(join(zoomDir, 'sammanstallning.json'), JSON.stringify(summary, null, 2));
  console.log(`\nDone. ${files.length}/${live.length} zoom images, ${sizeMb(totalBytes)} MB in data/zoom/. Failed this run: ${failed.length}. Dead main file: ${dead.length}.`);
  for (const entry of failed) console.log(`  id ${entry.id}: ${entry.error}`);
}

main().catch((error) => {
  console.error(`rendera-kartor failed: ${error.message}`);
  process.exitCode = 1;
});
