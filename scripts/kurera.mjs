// Local curation page for Dagens tidsresa (step 4) and the maker texts (Fable steg 4–5, punkt 5).
// Usage: npm run kurera  (then open http://127.0.0.1:4310)
// Each collection has three folders: drafts (dev only), approved (bundled) and rejected (never bundled).
// Binds to 127.0.0.1 only and never runs in the production build.
import { createReadStream } from 'node:fs';
import { mkdir, readdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createInterface } from 'node:readline';
import { join } from 'node:path';
import { checkMakerText } from './lib/maker-check.mjs';
import { checkStory } from './lib/story-check.mjs';

const PORT = 4310;
const HOST = '127.0.0.1';
const ID_PATTERN = /^[0-9a-z-]+$/;

const COLLECTIONS = {
  dagens: {
    idOf: (entry) => entry.id,
    folders: { utkast: 'content/dagens-utkast', godkand: 'content/dagens', avvisad: 'content/dagens-avvisade' },
  },
  kartmakare: {
    idOf: (entry) => entry.slug,
    folders: { utkast: 'content/kartmakare-utkast', godkand: 'content/kartmakare', avvisad: 'content/kartmakare-avvisade' },
  },
};

const page = await readFile(new URL('./kurera-sida.html', import.meta.url), 'utf8');

async function loadEntries(collection) {
  const entries = [];
  for (const [status, folder] of Object.entries(COLLECTIONS[collection].folders)) {
    await mkdir(folder, { recursive: true });
    for (const name of await readdir(folder)) {
      if (!name.endsWith('.json')) continue;
      entries.push({ status, entry: JSON.parse(await readFile(join(folder, name), 'utf8')) });
    }
  }
  return entries;
}

async function loadPosts(itemIds) {
  const posts = new Map();
  const lines = createInterface({ input: createReadStream('data/raw/poster.jsonl', 'utf8') });
  for await (const line of lines) {
    if (!line.trim()) continue;
    const post = JSON.parse(line);
    if (itemIds.has(post.id)) posts.set(post.id, post);
  }
  return posts;
}

async function loadCatalogue() {
  const makers = JSON.parse(await readFile('public/data/kartmakare.json', 'utf8'));
  const maps = JSON.parse(await readFile('public/data/kartor.json', 'utf8'));
  return { makers: new Map(makers.map((maker) => [maker.slug, maker])), maps: new Map(maps.map((map) => [map.id, map])) };
}

function send(res, code, body, type = 'application/json; charset=utf-8') {
  res.writeHead(code, { 'Content-Type': type });
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
}

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
}

const stories = await loadEntries('dagens');
const posts = await loadPosts(new Set(stories.map(({ entry }) => entry.itemId)));
const catalogue = await loadCatalogue();
console.log(`${stories.length} berättelser laddade, ${posts.size} poster hittade, ${catalogue.makers.size} kartmakare.`);

const problemsOf = {
  dagens: (story) => checkStory(story, posts.get(story.itemId)),
  kartmakare: (text) => checkMakerText(text, catalogue.makers.get(text.slug), catalogue.maps),
};

function storyRow(status, story) {
  const post = posts.get(story.itemId);
  return {
    status,
    id: story.id,
    text: story.text,
    problems: problemsOf.dagens(story),
    title: post ? post.titel : story.id,
    meta: post && [post.typ, post.tid, post.upphov, post.institution, post.licens].join(' · '),
    url: post?.url,
    image: post?.bild,
    sourceText: post?.beskrivning,
  };
}

function makerRow(status, text) {
  const maker = catalogue.makers.get(text.slug);
  const maps = (maker?.mapIds ?? []).map((id) => catalogue.maps.get(id)).filter(Boolean);
  return {
    status,
    id: text.slug,
    text: text.text,
    problems: problemsOf.kartmakare(text),
    title: maker ? maker.name : text.slug,
    meta: maker && [maker.lived, `${maps.length} kartor`].filter(Boolean).join(' · '),
    url: maps[0]?.sourceUrl,
    image: maps[0]?.thumb,
    // The maker's maps are the source for the text, so they replace the post description.
    sourceText: maps.map((map) => `${map.year.label}: ${map.title}`).join('\n'),
  };
}

const rowOf = { dagens: storyRow, kartmakare: makerRow };

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${HOST}`);
    const collection = url.searchParams.get('samling') ?? 'dagens';
    if (req.method === 'GET' && url.pathname === '/') return send(res, 200, page, 'text/html; charset=utf-8');
    if (!COLLECTIONS[collection]) return send(res, 400, { error: 'Okänd samling' });
    const { folders, idOf } = COLLECTIONS[collection];

    if (req.method === 'GET' && url.pathname === '/api/entries') {
      const rows = (await loadEntries(collection)).map(({ status, entry }) => rowOf[collection](status, entry));
      return send(res, 200, rows.sort((a, b) => a.id.localeCompare(b.id)));
    }
    if (req.method === 'POST' && url.pathname === '/api/entry') {
      const { id, to, text } = await readBody(req);
      if (!ID_PATTERN.test(id ?? '') || !folders[to]) return send(res, 400, { error: 'Ogiltig begäran' });
      const found = (await loadEntries(collection)).find(({ entry }) => idOf(entry) === id);
      if (!found) return send(res, 404, { error: 'Hittar inte texten' });
      const { entry, status: from } = found;
      if (typeof text === 'string' && text.trim()) entry.text = text.trim();
      entry.approved = to === 'godkand';
      await writeFile(join(folders[to], `${id}.json`), `${JSON.stringify(entry, null, 2)}\n`);
      if (from !== to) await unlink(join(folders[from], `${id}.json`));
      return send(res, 200, { ok: true, problems: problemsOf[collection](entry) });
    }
    return send(res, 404, { error: 'Finns inte' });
  } catch (error) {
    console.error(error);
    return send(res, 500, { error: 'Något gick fel, se terminalen' });
  }
});

server.listen(PORT, HOST, () => console.log(`Kurera: http://${HOST}:${PORT}  (Ctrl+C för att avsluta)`));
