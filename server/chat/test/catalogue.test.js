import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Catalogue } from '../src/catalogue.js';
import { parseQuery, yearRange } from '../src/queryText.js';

const item = (id, title, from, extra = {}) => ({
  id,
  type: 'Foto',
  title,
  year: { from, to: from, label: String(from) },
  creator: 'Okänd',
  institution: 'Stadsmuseet',
  licence: 'CC-BY',
  sourceUrl: `https://stockholmskallan.stockholm.se/post/${id}`,
  ...extra,
});

const files = {
  'kartor.json': [item(92, 'Plan af Stockholm', 1802, { type: 'Karta' }), item(93, 'Karta över Södermalm', 1733, { type: 'Karta' })],
  'gator/index.json': [{ slug: 'drottninggatan', name: 'Drottninggatan', count: 2 }],
  'gator/drottninggatan.json': { items: [item(1, 'Drottninggatan mot norr', 1905), item(2, 'Butik på Drottninggatan', 1960)] },
  'omraden/sodermalm/index.json': { id: 'sodermalm', name: 'Södermalm', decades: [{ decade: '1730', files: ['1730.json'] }] },
  'omraden/sodermalm/1730.json': { decade: '1730', items: [item(5, 'Katarina kyrka', 1735)] },
};

function catalogue() {
  const calls = [];
  const fetchJson = async (path) => {
    calls.push(path);
    return files[path] ?? null;
  };
  return { cat: new Catalogue({ fetchJson, areas: ['sodermalm'] }), calls };
}

test('parses years, decades and centuries', () => {
  assert.deepEqual(yearRange('på 1700-talet'), { from: 1700, to: 1799 });
  assert.deepEqual(yearRange('1880-talet'), { from: 1880, to: 1889 });
  assert.deepEqual(yearRange('mellan 1750 och 1800'), { from: 1750, to: 1800 });
  assert.equal(yearRange('inget år'), null);
  assert.deepEqual(parseQuery('Visa kartor över Södermalm').words, ['sodermalm']);
});

test('finds maps by words and returns only the public fields with an app path', async () => {
  const { cat } = catalogue();
  const { results } = await cat.search('Plan af Stockholm');
  assert.equal(results[0].id, 92);
  assert.equal(results[0].appPath, '/arkivet/kartboken/92');
  assert.deepEqual(Object.keys(results[0]).sort(), [
    'appPath', 'creator', 'description', 'id', 'institution', 'licence', 'sourceUrl', 'tid', 'title', 'type',
  ]);
});

test('finds street pictures with a year filter', async () => {
  const { cat } = catalogue();
  const { results } = await cat.search('Drottninggatan 1900-talet');
  assert.deepEqual(results.map((r) => r.id).sort(), [1, 2]);
  const early = await cat.search('Drottninggatan 1905');
  assert.deepEqual(early.results.map((r) => r.id), [1]);
  assert.equal(early.results[0].appPath, '/har/bilder-harifran/drottninggatan/1');
});

test('finds area items by name and decade, and maps by year', async () => {
  const { cat } = catalogue();
  const { results } = await cat.search('Södermalm på 1730-talet');
  assert.deepEqual(results.map((r) => r.id).sort(), [5, 93]);
  assert.equal(results.find((r) => r.id === 5).appPath, '/da-och-nu/tidslinje/sodermalm/1730/5');
});

test('says so when nothing matches, and caches fetched files', async () => {
  const { cat, calls } = catalogue();
  const none = await cat.search('ubåt');
  assert.equal(none.results.length, 0);
  assert.match(none.note, /Inga träffar/);
  const before = calls.length;
  await cat.search('ubåt');
  assert.equal(calls.length, before);
});

test('finds pictures in the Bildarkivet rows and links to their page', async () => {
  const index = {
    total: 1, sourceBase: 'https://stockholmskallan.stockholm.se/post/', types: ['Foto'], creators: ['Hertzberg, John'],
    institutions: ['Stadsmuseet'], licences: ['CC-BY'], decades: [{ decade: '1900', count: 1, files: ['1900.json'] }],
  };
  const rows = { items: [[16, 'Interiör från skolsal', '1900 till 1920', 1900, 1920, 0, 0, 0, 0, 'a.jpg', 'X', 0]] };
  const fetchJson = async (path) => ({ 'bilder/index.json': index, 'bilder/1900.json': rows })[path] ?? null;
  const cat = new Catalogue({ fetchJson, areas: [] });
  const { results } = await cat.search('skolsal Hertzberg');
  assert.equal(results[0].id, 16);
  assert.equal(results[0].creator, 'Hertzberg, John');
  assert.equal(results[0].tid, '1900 till 1920');
  assert.equal(results[0].appPath, '/arkivet/bildarkivet/1900/16');
  assert.equal(results[0].sourceUrl, 'https://stockholmskallan.stockholm.se/post/16');
});
