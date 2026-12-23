// Builds the catalogue in public/data/ from data/raw/poster.jsonl (SPEC §5).
// Usage: npm run build:data   (run `npm run probe:files` first to fill fullKind/fullBytes)
import { existsSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildCatalogue } from './lib/catalogue.mjs';
import { toDetail, toItem } from './lib/item.mjs';
import { buildReport } from './lib/report.mjs';
import { writeJson, writePaged } from './lib/write-json.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const rawPath = join(root, 'data/raw/poster.jsonl');
const probePath = join(root, 'data/kartor-filer.json');
const mapPinsPath = join(root, 'data/kartpunkter.json');
const outDir = join(root, 'public/data');

function readPosts() {
  if (!existsSync(rawPath)) throw new Error(`Missing ${rawPath}. Place poster.jsonl in data/raw/ first.`);
  const lines = readFileSync(rawPath, 'utf8').split('\n').filter((line) => line.trim() !== '');
  return lines.map((line, index) => {
    try {
      return JSON.parse(line);
    } catch (error) {
      throw new Error(`poster.jsonl line ${index + 1} is not valid JSON: ${error.message}`);
    }
  });
}

function readProbe() {
  if (!existsSync(probePath)) return {};
  return JSON.parse(readFileSync(probePath, 'utf8'));
}

/** Map pins from scripts/fetch-mappins.mjs; without the file the catalogue simply has no pins. */
function readMapPins() {
  if (!existsSync(mapPinsPath)) return {};
  return JSON.parse(readFileSync(mapPinsPath, 'utf8'));
}

/** Ids of maps that have a rendered zoom image in data/zoom/ (step 1b). */
function readZoomIds() {
  const dir = join(root, 'data/zoom');
  if (!existsSync(dir)) return new Set();
  return new Set(readdirSync(dir).filter((name) => /^\d+\.jpg$/.test(name)).map((name) => Number(name.replace('.jpg', ''))));
}

function listFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? listFiles(join(dir, entry.name)) : [join(dir, entry.name)],
  );
}

// Item ids of every Dagens tidsresa story, in all three curation folders (step 4). Each gets its own detail file,
// because most stories are photos or paintings and have no file under kartor/.
function readStoryItemIds() {
  const ids = new Set();
  // Försvunnet Stockholm places (several items each) and Promenader stops (one per stop) use the same detail files.
  const folders = [
    'content/dagens', 'content/dagens-utkast', 'content/dagens-avvisade',
    'content/forsvunnet', 'content/forsvunnet-utkast', 'content/promenader', 'content/promenader-utkast',
  ];
  for (const folder of folders) {
    const dir = join(root, folder);
    if (!existsSync(dir)) continue;
    for (const name of readdirSync(dir).filter((file) => file.endsWith('.json'))) {
      const entry = JSON.parse(readFileSync(join(dir, name), 'utf8'));
      const itemIds = entry.stops ? entry.stops.map((stop) => stop.itemId) : (entry.itemIds ?? [entry.itemId]);
      for (const id of itemIds) ids.add(id);
    }
  }
  return ids;
}

function clean() {
  for (const name of ['kartor.json', 'kartmakare.json', 'rapport.txt', 'kartor', 'omraden', 'gator', 'dagens']) {
    rmSync(join(outDir, name), { recursive: true, force: true });
  }
}

function main() {
  const posts = readPosts();
  const probe = readProbe();
  const zoomIds = readZoomIds();
  const mapPins = readMapPins();
  const catalogue = buildCatalogue(posts, { probe, zoomIds, mapPins });
  catalogue.probe = probe;
  clean();

  writeJson(join(outDir, 'kartor.json'), catalogue.maps.map(({ list }) => list));
  for (const { detail } of catalogue.maps) writeJson(join(outDir, 'kartor', `${detail.id}.json`), detail);
  writeJson(join(outDir, 'kartmakare.json'), catalogue.makers);

  const storyIds = readStoryItemIds();
  for (const post of posts.filter((p) => storyIds.has(p.id))) {
    writeJson(join(outDir, 'dagens', `${post.id}.json`), toDetail(post, toItem(post, { probe, zoomIds, mapPins })));
  }
  storyIds.forEach((id) => {
    if (!existsSync(join(outDir, 'dagens', `${id}.json`))) throw new Error(`Story item ${id} is not in poster.jsonl`);
  });

  for (const area of catalogue.areas) {
    const dir = join(outDir, 'omraden', area.id);
    const decades = [];
    for (const [decade, items] of area.decades) {
      const files = writePaged(dir, decade, { decade }, items);
      decades.push({ decade, count: items.length, files });
    }
    writeJson(join(dir, 'index.json'), { id: area.id, name: area.name, pattern: area.pattern, total: area.total, decades });
  }

  writeJson(
    join(outDir, 'gator', 'index.json'),
    catalogue.streetIndex.map(({ slug, name, count }) => ({ slug, name, count })),
  );
  for (const street of catalogue.streets) {
    writePaged(join(outDir, 'gator'), street.slug, { slug: street.slug, name: street.name, count: street.count }, street.items);
  }

  const files = listFiles(outDir).filter((file) => !file.endsWith('.gitkeep'));
  const sizes = files.map((file) => ({ name: relative(outDir, file).replaceAll('\\', '/'), bytes: statSync(file).size }));
  const largestFile = sizes.reduce((max, file) => (file.bytes > max.bytes ? file : max), sizes[0]);
  const report = buildReport(catalogue, {
    fileCount: sizes.length,
    totalBytes: sizes.reduce((sum, file) => sum + file.bytes, 0),
    largestFile,
    probeCount: Object.keys(probe).length,
  });
  writeFileSync(join(outDir, 'rapport.txt'), report);
  console.log(report.split('\n').slice(0, 3).join('\n'));
  console.log(`Wrote ${sizes.length} files to public/data. Largest: ${largestFile.name} (${(largestFile.bytes / 1024).toFixed(0)} KB).`);
}

try {
  main();
} catch (error) {
  console.error(`build-data failed: ${error.message}`);
  process.exitCode = 1;
}
