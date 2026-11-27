// JSON writers. No catalogue file may exceed MAX_BYTES (SPEC §5); long lists are split into pages.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

export const MAX_BYTES = 500 * 1024;
const PAGE_BYTES = 400 * 1024; // headroom below the hard limit

export function writeJson(path, data) {
  const text = JSON.stringify(data);
  const bytes = Buffer.byteLength(text);
  if (bytes > MAX_BYTES) throw new Error(`${path} is ${bytes} bytes, over the ${MAX_BYTES} byte limit`);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
  return bytes;
}

/**
 * Writes `<name>.json` = { ...header, items, pages } and, if the items do not fit in one file,
 * `<name>-2.json`, `<name>-3.json` ... = { items }. `pages` lists the extra file names.
 * @returns {string[]} file names written (relative to dir)
 */
export function writePaged(dir, name, header, items) {
  const chunks = [];
  let current = [];
  let size = 0;
  for (const item of items) {
    const itemBytes = Buffer.byteLength(JSON.stringify(item)) + 1;
    if (current.length > 0 && size + itemBytes > PAGE_BYTES) {
      chunks.push(current);
      current = [];
      size = 0;
    }
    current.push(item);
    size += itemBytes;
  }
  chunks.push(current);

  const files = chunks.map((_, index) => (index === 0 ? `${name}.json` : `${name}-${index + 1}.json`));
  chunks.forEach((chunk, index) => {
    const body = index === 0 ? { ...header, items: chunk, pages: files.slice(1) } : { items: chunk };
    writeJson(join(dir, files[index]), body);
  });
  return files;
}
