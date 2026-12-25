// Builds the text store in public/data/texter/ from data/raw/poster.jsonl (streamed, never read whole):
// the source's own description and places for every picture, one file per id bucket (scripts/lib/texts.mjs).
// Usage: npm run build:texter  (also run by npm run build:data)
import { createReadStream, existsSync, readdirSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { buildTexts } from './lib/texts.mjs';
import { writeJson } from './lib/write-json.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const rawPath = join(root, 'data/raw/poster.jsonl');
const outDir = join(root, 'public/data/texter');

async function* readPosts() {
  if (!existsSync(rawPath)) throw new Error(`Missing ${rawPath}. Place poster.jsonl in data/raw/ first.`);
  const lines = createInterface({ input: createReadStream(rawPath, 'utf8'), crlfDelay: Infinity });
  let number = 0;
  for await (const line of lines) {
    number += 1;
    if (!line.trim()) continue;
    try {
      yield JSON.parse(line);
    } catch (error) {
      throw new Error(`poster.jsonl line ${number} is not valid JSON: ${error.message}`);
    }
  }
}

async function main() {
  const posts = [];
  for await (const post of readPosts()) posts.push(post);
  const buckets = buildTexts(posts);

  rmSync(outDir, { recursive: true, force: true });
  let entries = 0;
  let described = 0;
  for (const [bucket, texts] of buckets) {
    writeJson(join(outDir, `${bucket}.json`), texts);
    for (const entry of Object.values(texts)) {
      entries += 1;
      if (entry.d) described += 1;
    }
  }

  const sizes = readdirSync(outDir).map((name) => ({ name, bytes: statSync(join(outDir, name)).size }));
  const totalBytes = sizes.reduce((sum, file) => sum + file.bytes, 0);
  const largest = sizes.reduce((max, file) => (file.bytes > max.bytes ? file : max), sizes[0]);
  console.log(`Texter: ${entries} pictures with text, ${described} with a description.`);
  console.log(`Wrote ${sizes.length} files to public/data/texter, ${(totalBytes / 1024 / 1024).toFixed(1)} MB. ` +
    `Largest ${largest.name} ${(largest.bytes / 1024).toFixed(0)} KB.`);
}

main().catch((error) => {
  console.error(`build-texter failed: ${error.message}`);
  process.exitCode = 1;
});
