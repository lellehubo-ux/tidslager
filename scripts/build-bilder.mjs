// Builds Bildarkivet's catalogue in public/data/bilder/ from data/raw/poster.jsonl (streamed, never read whole).
// Usage: npm run build:bilder  (also run by npm run build:data)
import { createReadStream, existsSync, readdirSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { buildPictures, isPicture, pictureIndex } from './lib/pictures.mjs';
import { writeJson, writePaged } from './lib/write-json.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const rawPath = join(root, 'data/raw/poster.jsonl');
const outDir = join(root, 'public/data/bilder');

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
  for await (const post of readPosts()) if (isPicture(post)) posts.push(post);
  const built = buildPictures(posts);
  const index = pictureIndex(built);

  rmSync(outDir, { recursive: true, force: true });
  index.decades = index.decades.map((entry, at) => ({
    ...entry,
    files: writePaged(outDir, entry.decade, { decade: entry.decade }, built.decades[at].rows),
  }));
  writeJson(join(outDir, 'index.json'), index);

  const sizes = readdirSync(outDir).map((name) => ({ name, bytes: statSync(join(outDir, name)).size }));
  const totalBytes = sizes.reduce((sum, file) => sum + file.bytes, 0);
  const largest = sizes.reduce((max, file) => (file.bytes > max.bytes ? file : max), sizes[0]);
  console.log(`Bildarkivet: ${built.total} pictures in ${index.decades.length} decades.`);
  console.log(`Wrote ${sizes.length} files to public/data/bilder, ${(totalBytes / 1024 / 1024).toFixed(1)} MB. ` +
    `Index ${(sizes.find((f) => f.name === 'index.json').bytes / 1024).toFixed(0)} KB, largest ${largest.name} ${(largest.bytes / 1024).toFixed(0)} KB.`);
}

main().catch((error) => {
  console.error(`build-bilder failed: ${error.message}`);
  process.exitCode = 1;
});
