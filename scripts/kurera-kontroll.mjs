// Step 4: checks story files against the raw posts. Usage: node scripts/kurera-kontroll.mjs <dir | file.json>...
// A file may hold one story or an array of stories. Exit code 1 if any story has problems.
import { createReadStream, existsSync } from 'node:fs';
import { readdir, readFile, stat } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import { join } from 'node:path';
import { checkStory } from './lib/story-check.mjs';

const targets = process.argv.slice(2);
if (targets.length === 0) {
  console.error('Usage: node scripts/kurera-kontroll.mjs <dir | file.json>...');
  process.exit(1);
}

const files = [];
for (const target of targets) {
  if ((await stat(target)).isDirectory()) {
    for (const name of await readdir(target)) if (name.endsWith('.json')) files.push(join(target, name));
  } else {
    files.push(target);
  }
}

const stories = [];
for (const file of files) {
  const parsed = JSON.parse(await readFile(file, 'utf8'));
  for (const story of Array.isArray(parsed) ? parsed : [parsed]) stories.push({ file, story });
}

const wanted = new Set(stories.map(({ story }) => story.itemId));
const posts = new Map();
const lines = createInterface({ input: createReadStream('data/raw/poster.jsonl', 'utf8') });
for await (const line of lines) {
  if (!line.trim()) continue;
  const post = JSON.parse(line);
  if (wanted.has(post.id)) posts.set(post.id, post);
}

let failed = 0;
const seenItems = new Map();
for (const { file, story } of stories) {
  const problems = checkStory(story, posts.get(story.itemId));
  if (seenItems.has(story.itemId)) problems.push(`dubblett av ${seenItems.get(story.itemId)}`);
  seenItems.set(story.itemId, story.id);
  if (!existsSync(join('public/data/dagens', `${story.itemId}.json`))) {
    problems.push(`saknar public/data/dagens/${story.itemId}.json, kör npm run build:data`);
  }
  if (problems.length > 0) {
    failed += 1;
    console.log(`FEL ${story.id} (${file})`);
    problems.forEach((problem) => console.log(`   - ${problem}`));
  }
}
console.log(`${stories.length} berättelser, ${failed} med problem`);
process.exit(failed > 0 ? 1 : 0);
