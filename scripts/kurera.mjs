// Step 4: local curation page for Dagens tidsresa. Usage: npm run kurera  (then open http://127.0.0.1:4310)
// Folders: content/dagens-utkast (drafts), content/dagens (approved, bundled), content/dagens-avvisade (rejected).
// Binds to 127.0.0.1 only and never runs in the production build.
import { createReadStream } from 'node:fs';
import { mkdir, readdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createInterface } from 'node:readline';
import { join } from 'node:path';
import { checkStory } from './lib/story-check.mjs';

const PORT = 4310;
const HOST = '127.0.0.1';
const FOLDERS = { utkast: 'content/dagens-utkast', godkand: 'content/dagens', avvisad: 'content/dagens-avvisade' };
const ID_PATTERN = /^[0-9a-z-]+$/;

const page = await readFile(new URL('./kurera-sida.html', import.meta.url), 'utf8');

async function loadStories() {
  const stories = [];
  for (const [status, folder] of Object.entries(FOLDERS)) {
    await mkdir(folder, { recursive: true });
    for (const name of await readdir(folder)) {
      if (!name.endsWith('.json')) continue;
      stories.push({ status, story: JSON.parse(await readFile(join(folder, name), 'utf8')) });
    }
  }
  return stories;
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

function statusOf(id, all) {
  return all.find(({ story }) => story.id === id)?.status;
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

const stories = await loadStories();
const posts = await loadPosts(new Set(stories.map(({ story }) => story.itemId)));
console.log(`${stories.length} berättelser laddade, ${posts.size} poster hittade.`);

const server = createServer(async (req, res) => {
  try {
    if (req.method === 'GET' && req.url === '/') return send(res, 200, page, 'text/html; charset=utf-8');
    if (req.method === 'GET' && req.url === '/api/stories') {
      const all = await loadStories();
      const rows = all.map(({ status, story }) => {
        const post = posts.get(story.itemId);
        return {
          status,
          story,
          problems: checkStory(story, post),
          post: post && {
            titel: post.titel, typ: post.typ, tid: post.tid, upphov: post.upphov, institution: post.institution,
            licens: post.licens, bild: post.bild, beskrivning: post.beskrivning, url: post.url,
          },
        };
      });
      return send(res, 200, rows.sort((a, b) => a.story.id.localeCompare(b.story.id)));
    }
    if (req.method === 'POST' && req.url === '/api/story') {
      const { id, to, text } = await readBody(req);
      if (!ID_PATTERN.test(id ?? '') || !FOLDERS[to]) return send(res, 400, { error: 'Ogiltig begäran' });
      const all = await loadStories();
      const from = statusOf(id, all);
      if (!from) return send(res, 404, { error: 'Hittar inte berättelsen' });
      const story = all.find((row) => row.story.id === id).story;
      if (typeof text === 'string' && text.trim()) story.text = text.trim();
      story.approved = to === 'godkand';
      const target = join(FOLDERS[to], `${id}.json`);
      await writeFile(target, `${JSON.stringify(story, null, 2)}\n`);
      if (from !== to) await unlink(join(FOLDERS[from], `${id}.json`));
      return send(res, 200, { ok: true, problems: checkStory(story, posts.get(story.itemId)) });
    }
    return send(res, 404, { error: 'Finns inte' });
  } catch (error) {
    console.error(error);
    return send(res, 500, { error: 'Något gick fel, se terminalen' });
  }
});

server.listen(PORT, HOST, () => console.log(`Kurera: http://${HOST}:${PORT}  (Ctrl+C för att avsluta)`));
