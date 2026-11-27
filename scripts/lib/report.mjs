// Plain-text report (public/data/rapport.txt) shown to Lelle at GRIND 2.
const CONTROL_STREETS = {
  valhallavagen: 326,
  artillerigatan: 160,
  eriksbergsgatan: 34,
  kattgrand: 9,
  baltgatan: 2,
};

function countBy(list, key) {
  const counts = new Map();
  for (const entry of list) counts.set(key(entry), (counts.get(key(entry)) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]);
}

function lines(title, rows) {
  return ['', title, ...rows.map(([name, count]) => `  ${String(count).padStart(6)}  ${name}`)];
}

/** @param {ReturnType<import('./catalogue.mjs').buildCatalogue>} catalogue */
export function buildReport(catalogue, { fileCount, totalBytes, largestFile, probeCount }) {
  const { items, areas, streetIndex, maps, makers, mapsPerArea } = catalogue;
  const out = [`Tidslager datarapport`, `Poster: ${items.length}   Kartor: ${maps.length}`];

  out.push(...lines('Poster per typ', countBy(items, ({ post }) => post.typ)));
  out.push(
    ...lines(
      'Poster med bild i områdesfiler (Karta, Foto, Bildkonst, Ritning)',
      areas.map((area) => [area.name, area.total]),
    ),
  );
  out.push(
    ...lines(
      'Kartor per område (alla fem fält, kontrollsiffror att föra in i BYGGSEKVENS; v1.0-mönster: Söder 80, Östermalm 70, Gamla stan 58, City 54)',
      areas.map((area) => [area.name, mapsPerArea[area.id]]),
    ),
  );

  out.push('', 'Frågor till GRIND 2: träffar som missas av strikt helord (bara genitiv eller sammansättning, t.ex. "Östermalms", "Södermalmstorg")');
  for (const area of areas) {
    const extra = catalogue.looseExtra[area.id];
    out.push(`  ${area.name}: ${extra.all} poster, varav ${extra.maps} kartor, kommer inte med`);
  }

  out.push('', 'Kontrollgator (förväntat i parentes)');
  for (const [slug, expected] of Object.entries(CONTROL_STREETS)) {
    const count = catalogue.streetPosts.get(slug) ?? 0;
    const note = count < 5 ? ' (under 5 poster, ingen egen gatufil)' : '';
    out.push(`  ${slug}: ${count} (${expected})${note}`);
  }
  out.push(`  Gator med minst 5 poster: ${streetIndex.length}`);
  out.push(...lines('Topp 40 gator', streetIndex.slice(0, 40).map((s) => [s.name, s.count])));

  const unparsed = items.filter(({ item }) => item.year.from === null);
  out.push(...lines(`Årtal som inte gick att tolka: ${unparsed.length} (visas som "okänt årtionde")`, countBy(unparsed, ({ post }) => post.typ)));
  const odd = unparsed.filter(({ post }) => post.tid.trim() !== '-' && post.tid.trim() !== '');
  out.push(`  Varav med text i tid som inte tolkades: ${odd.length}`);
  for (const { post } of odd.slice(0, 15)) out.push(`    id ${post.id}: tid ${JSON.stringify(post.tid)}`);

  out.push('', `Kartmakare: ${makers.length} (${makers.filter((m) => m.kind === 'person').length} personer, ${makers.filter((m) => m.kind === 'institution').length} institutioner)`);
  for (const maker of makers.slice(0, 15)) out.push(`  ${String(maker.mapIds.length).padStart(4)}  ${maker.name} [${maker.kind}]`);
  const okand = maps.filter(({ detail }) => /^okänd/i.test(detail.creator)).length;
  out.push(`  Kartor med upphov "Okänd": ${okand} (ingår inte bland kartmakarna)`);

  if (probeCount === 0) {
    out.push('', 'Huvudfiler: ingen probe-körning ännu (kör npm run probe:files). fullKind kommer från filändelse.');
  } else {
    const dead = maps.filter(({ detail }) => catalogue.probe?.[detail.id] && catalogue.probe[detail.id].status !== 200);
    out.push('', `Huvudfiler probade: ${probeCount}. Döda eller felande: ${dead.length}`);
    for (const { detail } of dead) {
      const result = catalogue.probe[detail.id];
      out.push(`  id ${detail.id}: status ${result.status ?? result.error}  ${detail.full}`);
    }
  }

  out.push('', `Filer i public/data: ${fileCount}, totalt ${(totalBytes / 1024 / 1024).toFixed(1)} MB. Största fil: ${largestFile.name} (${(largestFile.bytes / 1024).toFixed(0)} KB, gräns 500 KB).`);
  return out.join('\n') + '\n';
}
