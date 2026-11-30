// Step 4 helper: picks story candidates per area from the raw posts, so that curation agents never
// have to read the 66 MB file. Usage: node scripts/kurera-kandidater.mjs <outDir> [perDecade] [perArea]
import { createReadStream } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import { join } from 'node:path';
import { AREAS, areasOf } from './lib/areas.mjs';
import { IMAGE_TYPES } from './lib/item.mjs';
import { parseYear } from './lib/parse-year.mjs';

const MIN_DESCRIPTION = 200;
const MAX_DESCRIPTION = 1500;

const [outDir, perDecadeArg = '3', perAreaArg = '110'] = process.argv.slice(2);
if (!outDir) {
  console.error('Usage: node scripts/kurera-kandidater.mjs <outDir> [perDecade] [perArea]');
  process.exit(1);
}
const perDecade = Number(perDecadeArg);
const perArea = Number(perAreaArg);

const byArea = new Map(AREAS.map((area) => [area.id, []]));
const lines = createInterface({ input: createReadStream('data/raw/poster.jsonl', 'utf8') });
for await (const line of lines) {
  if (!line.trim()) continue;
  const post = JSON.parse(line);
  const description = (post.beskrivning ?? '').trim();
  if (!IMAGE_TYPES.has(post.typ) || !post.bild || description.length < MIN_DESCRIPTION) continue;
  const year = parseYear(post.tid, post.skapad);
  if (year.from === null) continue;
  for (const area of areasOf(post)) {
    byArea.get(area)?.push({
      id: post.id,
      typ: post.typ,
      titel: post.titel,
      tid: post.tid,
      decade: Math.floor(year.from / 10) * 10,
      upphov: post.upphov,
      institution: post.institution,
      sokord: post.sokord,
      url: post.url,
      beskrivning: description.slice(0, MAX_DESCRIPTION),
    });
  }
}

await mkdir(outDir, { recursive: true });
for (const [areaId, posts] of byArea) {
  // Longest descriptions first within each decade, so that the spread over time is kept.
  const decades = new Map();
  for (const post of posts.sort((a, b) => b.beskrivning.length - a.beskrivning.length)) {
    const list = decades.get(post.decade) ?? [];
    if (list.length < perDecade) list.push(post);
    decades.set(post.decade, list);
  }
  const picked = [...decades.values()].flat().sort((a, b) => a.decade - b.decade).slice(0, perArea);
  await writeFile(join(outDir, `${areaId}.json`), JSON.stringify(picked, null, 1));
  console.log(`${areaId}: ${posts.length} eligible, ${picked.length} written`);
}
