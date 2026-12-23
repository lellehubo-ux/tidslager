// Försvunnet Stockholm: checks place files against the raw posts (hard rule 1).
// Usage: node scripts/forsvunnet-kontroll.mjs <dir>... Exit code 1 if any place has problems.
// Limitation: the text is checked against all the place's posts together, so a number from post A also passes a
// sentence that belongs to post B. Fine for one or two posts per place; read the text against each post when approving.
import { createReadStream, existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import { join } from 'node:path';
import { checkText, sourceTextOf } from './lib/story-check.mjs';

const dirs = process.argv.slice(2);
if (dirs.length === 0) {
  console.error('Usage: node scripts/forsvunnet-kontroll.mjs <dir>...');
  process.exit(1);
}

const places = [];
for (const dir of dirs) {
  if (!existsSync(dir)) continue;
  for (const name of await readdir(dir)) {
    if (name.endsWith('.json')) places.push({ file: join(dir, name), place: JSON.parse(await readFile(join(dir, name), 'utf8')) });
  }
}

const wanted = new Set(places.flatMap(({ place }) => place.itemIds));
const posts = new Map();
const lines = createInterface({ input: createReadStream('data/raw/poster.jsonl', 'utf8') });
for await (const line of lines) {
  if (!line.trim()) continue;
  const post = JSON.parse(line);
  if (wanted.has(post.id)) posts.set(post.id, post);
}

let failed = 0;
for (const { file, place } of places) {
  const found = place.itemIds.map((id) => posts.get(id));
  const problems = [];
  place.itemIds.forEach((id, i) => {
    if (!found[i]) problems.push(`itemId ${id} finns inte i råfilen`);
    else if (!found[i].bild) problems.push(`itemId ${id} saknar bild`);
    if (!existsSync(join('public/data/dagens', `${id}.json`))) problems.push(`saknar public/data/dagens/${id}.json, kör npm run build:data`);
  });
  const present = found.filter(Boolean);
  problems.push(...checkText(place.text, sourceTextOf(present)));
  // The title is shown as a heading, so it must come from the posts too.
  for (const word of place.title.match(/\p{L}{5,}/gu) ?? []) {
    if (!sourceTextOf(present).includes(word.toLowerCase().slice(0, 5))) problems.push(`rubrikordet "${word}" finns inte i postens fält`);
  }
  const urls = present.map((post) => post.url);
  if (JSON.stringify(place.sourceUrls) !== JSON.stringify(urls)) problems.push(`sourceUrls ska vara ${JSON.stringify(urls)}`);
  if (place.approved !== false && place.approved !== true) problems.push('approved saknas');
  if (problems.length > 0) {
    failed += 1;
    console.log(`FEL ${place.id} (${file})`);
    problems.forEach((problem) => console.log(`   - ${problem}`));
  }
}
console.log(`${places.length} platser, ${failed} med problem`);
process.exit(failed > 0 ? 1 : 0);
