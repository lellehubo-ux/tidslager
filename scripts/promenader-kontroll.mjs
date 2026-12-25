// Promenader: checks walk files against the raw posts and the walk's map (hard rule 1).
// Usage: node scripts/promenader-kontroll.mjs <dir>... Exit code 1 if any walk has problems.
import { createReadStream, existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import { join } from 'node:path';
import { checkText, sourceTextOf } from './lib/story-check.mjs';

const dirs = process.argv.slice(2);
const walks = [];
for (const dir of dirs) {
  if (!existsSync(dir)) continue;
  for (const name of await readdir(dir)) {
    if (name.endsWith('.json')) walks.push({ file: join(dir, name), walk: JSON.parse(await readFile(join(dir, name), 'utf8')) });
  }
}

const wanted = new Set(walks.flatMap(({ walk }) => walk.stops.map((stop) => stop.itemId)));
const posts = new Map();
const lines = createInterface({ input: createReadStream('data/raw/poster.jsonl', 'utf8') });
for await (const line of lines) {
  if (!line.trim()) continue;
  const post = JSON.parse(line);
  if (wanted.has(post.id)) posts.set(post.id, post);
}

let failed = 0;
for (const { file, walk } of walks) {
  const problems = [];
  const georefPath = join('public/data/georef', `${walk.mapId}.json`);
  const image = existsSync(georefPath) ? JSON.parse(await readFile(georefPath, 'utf8')).image : null;
  if (!image) problems.push(`kartan ${walk.mapId} är inte inpassad (saknar ${georefPath})`);
  if (walk.approved !== false && walk.approved !== true) problems.push('approved saknas');
  // Title and stop names are the app's own UI text: no long dash (hard rule 7).
  if (walk.title.includes('—')) problems.push('titeln har långt tankstreck (—), använd –');
  walk.stops.forEach((stop, i) => {
    const tag = `stopp ${i + 1} (${stop.name})`;
    if (stop.name.includes('—')) problems.push(`${tag}: namnet har långt tankstreck (—), använd –`);
    const post = posts.get(stop.itemId);
    if (!post) {
      problems.push(`${tag}: itemId ${stop.itemId} finns inte i råfilen`);
      return;
    }
    if (!post.bild) problems.push(`${tag}: posten saknar bild`);
    if (stop.sourceUrl !== post.url) problems.push(`${tag}: sourceUrl ska vara ${post.url}`);
    if (!existsSync(join('public/data/dagens', `${stop.itemId}.json`))) problems.push(`${tag}: saknar detaljfil, kör npm run build:data`);
    checkText(stop.text, sourceTextOf([post])).forEach((p) => problems.push(`${tag}: ${p}`));
    if (!stop.mapLabel) problems.push(`${tag}: mapLabel saknas`);
    if (image && !(stop.px >= 0 && stop.py >= 0 && stop.px <= image.width && stop.py <= image.height)) {
      problems.push(`${tag}: punkten ligger utanför kartbilden`);
    }
  });
  if (problems.length > 0) {
    failed += 1;
    console.log(`FEL ${walk.id} (${file})`);
    problems.forEach((p) => console.log(`   - ${p}`));
  }
}
console.log(`${walks.length} promenader, ${failed} med problem`);
process.exit(failed > 0 ? 1 : 0);
