// Turns the hand-filled templates in private/ into the import files (BYGGSEKVENS steg 6).
// Usage: npm run slakt
//   - first run: copies the templates to private/slakt-mall.json and private/mina-platser-mall.json
//   - next runs: reads them, removes living persons and writes private/slakt.json and private/mina-platser.json
// Runs only on Lelle's computer. Prints counts only, never names or other content (hard rule 3).
// Reuses the app's own rules through Node's type stripping, so the filter is the same here and on the device.
import { access, copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseFamily, parsePlaces } from '../src/personal/validate.ts';

// `--dir <folder>` points the script at another folder than private/ (used to test it without real data).
const dirAt = process.argv.indexOf('--dir');
const DIR = dirAt > -1 && process.argv[dirAt + 1] ? process.argv[dirAt + 1] : 'private';

const JOBS = [
  {
    label: 'Släkten',
    template: 'scripts/mallar/slakt-mall.json',
    input: join(DIR, 'slakt-mall.json'),
    output: join(DIR, 'slakt.json'),
    hasExample: (json) => (json.persons ?? []).some((p) => p?.name === 'Förnamn Efternamn'),
    convert: (json) => {
      const { file, removed, skipped } = parseFamily(json);
      file.exportedAt ||= new Date().toISOString().slice(0, 10);
      const attachments = file.persons.reduce((sum, p) => sum + (p.attachments?.length ?? 0), 0);
      return {
        file,
        summary: `${file.persons.length} personer och ${attachments} bilagor, ${removed} borttagna (levande eller utan födelseår), ${skipped} utan namn`,
      };
    },
  },
  {
    label: 'Mina gator',
    template: 'scripts/mallar/mina-platser-mall.json',
    input: join(DIR, 'mina-platser-mall.json'),
    output: join(DIR, 'mina-platser.json'),
    hasExample: (json) => (json.places ?? []).some((p) => p?.name === 'Exempelgatan'),
    convert: (json) => {
      const { file, skipped } = parsePlaces(json);
      return { file, summary: `${file.places.length} platser, ${skipped} utan namn` };
    },
  },
];

const exists = (path) => access(path).then(() => true, () => false);

await mkdir(join(DIR, 'bilagor'), { recursive: true });
for (const job of JOBS) {
  if (!(await exists(job.input))) {
    await copyFile(job.template, job.input);
    console.log(`${job.label}: mallen är skapad, ${job.input}. Fyll i den och kör npm run slakt igen.`);
    continue;
  }
  let json;
  try {
    json = JSON.parse(await readFile(job.input, 'utf8'));
  } catch {
    // The parser's message can quote the file, so it is not printed.
    console.log(`${job.label}: ${job.input} kunde inte läsas som JSON. Öppna filen i VS Code, som markerar felet.`);
    process.exitCode = 1;
    continue;
  }
  // The template's example row is invented; it must never reach the app as a real person or place (hard rule 1).
  if (job.hasExample(json)) {
    console.log(`${job.label}: mallens exempel är kvar i ${job.input}. Ta bort det och kör npm run slakt igen. Inget skrevs.`);
    process.exitCode = 1;
    continue;
  }
  const { file, summary } = job.convert(json);
  await writeFile(job.output, `${JSON.stringify(file, null, 2)}\n`);
  console.log(`${job.label}: ${summary}. Skrivet till ${job.output}.`);
}
