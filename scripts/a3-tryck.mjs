// Makes an A3 print file for one map (BYGGSEKVENS step 7). Runs on Lelle's computer.
// Uses the main file (huvudfil) when it can: a PDF page is embedded as is (no quality loss),
// a JPG/PNG is embedded at full resolution. Falls back to the local zoom image (data/zoom/<id>.jpg).
// Every text on the sheet comes from the catalogue fields (CLAUDE.md hard rule 1).
// Output: print/a3-<id>.pdf (gitignored).
// Usage: node scripts/a3-tryck.mjs <map id> [--zoom]   (--zoom skips the main file)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PDFDict, PDFDocument, PDFName, PDFStream, PageSizes, StandardFonts, rgb } from 'pdf-lib';

const root = fileURLToPath(new URL('..', import.meta.url));
const MM = 72 / 25.4;
const MARGIN = 12 * MM;
const CAPTION_GAP = 5 * MM;
const TEXT = rgb(0.15, 0.15, 0.15);
const MUTED = rgb(0.4, 0.4, 0.4);

const id = Number(process.argv[2]);
const zoomOnly = process.argv.includes('--zoom');
if (!Number.isInteger(id)) {
  console.error('Usage: node scripts/a3-tryck.mjs <map id> [--zoom]');
  process.exit(1);
}

const maps = JSON.parse(readFileSync(join(root, 'public/data/kartor.json'), 'utf8'));
const map = maps.find((m) => m.id === id);
if (!map) {
  console.error(`No map with id ${id} in public/data/kartor.json`);
  process.exit(1);
}

async function download(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return new Uint8Array(await res.arrayBuffer());
}

/** Largest raster image on a PDF page, or null when the page has none (pure vector). */
function largestRaster(pdfPage) {
  const xObjects = pdfPage.node.Resources()?.lookup(PDFName.of('XObject'), PDFDict);
  let best = null;
  for (const [, ref] of xObjects?.entries() ?? []) {
    const stream = pdfPage.doc.context.lookup(ref);
    if (!(stream instanceof PDFStream)) continue;
    if (stream.dict.get(PDFName.of('Subtype'))?.toString() !== '/Image') continue;
    const width = stream.dict.lookup(PDFName.of('Width'))?.asNumber?.() ?? 0;
    const height = stream.dict.lookup(PDFName.of('Height'))?.asNumber?.() ?? 0;
    if (!best || width * height > best.width * best.height) best = { width, height };
  }
  return best;
}

/**
 * Returns { draw(page, box), width, height, pixelWidth, source } for the best available picture.
 * pixelWidth is the raster width used for the dpi report; undefined for a vector PDF.
 */
async function loadArtwork(doc) {
  if (!zoomOnly && map.full) {
    try {
      const bytes = await download(map.full);
      if (map.fullKind === 'pdf') {
        const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
        const srcPage = src.getPage(0);
        if (srcPage.getRotation().angle % 360 !== 0) {
          // pdf-lib's embedPage ignores /Rotate; the zoom image was rendered with it applied.
          console.log('PDF-sidan är roterad, använder zoombilden.');
        } else {
          const raster = largestRaster(srcPage);
          const embedded = await doc.embedPage(srcPage);
          const source = raster ? `huvudfil (PDF, raster ${raster.width} × ${raster.height} px)` : 'huvudfil (PDF, vektor)';
          return { ...embedded.size(), pixelWidth: raster?.width, source, draw: (page, box) => page.drawPage(embedded, box) };
        }
      } else {
        const isPng = bytes[0] === 0x89 && bytes[1] === 0x50;
        const isJpg = bytes[0] === 0xff && bytes[1] === 0xd8;
        if (isPng || isJpg) {
          const image = isPng ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
          return { width: image.width, height: image.height, pixelWidth: image.width, source: `huvudfil (${isPng ? 'PNG' : 'JPG'})`, draw: (page, box) => page.drawImage(image, box) };
        }
        console.log('Main file is neither PDF, JPG nor PNG, using the zoom image.');
      }
    } catch (err) {
      console.log(`Main file could not be used (${err.message}), using the zoom image.`);
    }
  }
  const zoomPath = join(root, 'data/zoom', map.zoom ?? `${id}.jpg`);
  if (!existsSync(zoomPath)) throw new Error(`No zoom image at ${zoomPath}`);
  const image = await doc.embedJpg(readFileSync(zoomPath));
  return { width: image.width, height: image.height, pixelWidth: image.width, source: `zoombild (${image.width} × ${image.height} px)`, draw: (page, box) => page.drawImage(image, box) };
}

/** Greedy word wrap for one paragraph. */
function wrap(text, font, size, maxWidth) {
  const lines = [];
  let line = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (line && font.widthOfTextAtSize(next, size) > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

async function main() {
  const doc = await PDFDocument.create();
  doc.setTitle(map.title);
  doc.setAuthor(map.creator ?? '');
  doc.setSubject(map.sourceUrl);

  const art = await loadArtwork(doc);
  const landscape = art.width > art.height;
  const [w, h] = landscape ? [PageSizes.A3[1], PageSizes.A3[0]] : PageSizes.A3;
  const page = doc.addPage([w, h]);
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const textWidth = w - 2 * MARGIN;

  // Caption, bottom up: source link, catalogue fields, title with year.
  // Many titles already end with the year ("... 1850"); do not repeat it.
  const yearLabel = map.year?.label ?? '';
  const title = yearLabel && !map.title.trim().endsWith(yearLabel) ? `${map.title} ${yearLabel}` : map.title;
  const titleLines = wrap(title.trim(), bold, 13, textWidth);
  const facts = [map.creator, map.institution, map.objectId, map.licence].filter(Boolean).join(' · ');
  const factLines = wrap(facts, regular, 9, textWidth);
  const lines = [
    ...titleLines.map((t) => ({ t, font: bold, size: 13, color: TEXT })),
    ...factLines.map((t) => ({ t, font: regular, size: 9, color: MUTED })),
    { t: `Källa: ${map.sourceUrl}`, font: regular, size: 9, color: MUTED },
  ];
  const captionHeight = lines.reduce((sum, l) => sum + l.size * 1.3, 0);
  let y = MARGIN + captionHeight;
  for (const l of lines) {
    y -= l.size * 1.3;
    page.drawText(l.t, { x: MARGIN, y: y + l.size * 0.25, size: l.size, font: l.font, color: l.color });
  }

  // Map, scaled to fit the area above the caption and centred.
  const boxW = textWidth;
  const boxH = h - 2 * MARGIN - captionHeight - CAPTION_GAP;
  const scale = Math.min(boxW / art.width, boxH / art.height);
  const drawW = art.width * scale;
  const drawH = art.height * scale;
  art.draw(page, {
    x: MARGIN + (boxW - drawW) / 2,
    y: MARGIN + captionHeight + CAPTION_GAP + (boxH - drawH) / 2,
    width: drawW,
    height: drawH,
  });

  const outDir = join(root, 'print');
  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, `a3-${id}.pdf`);
  writeFileSync(outPath, await doc.save());
  // Approximation: assumes the largest raster spans the whole source page (true for scanned maps).
  const dpi = art.pixelWidth ? Math.round(art.pixelWidth / (drawW / 72)) : null;
  console.log(`A3 ${landscape ? 'liggande' : 'stående'}, källa: ${art.source}, upplösning: ${dpi ? `ca ${dpi} dpi` : 'vektor'}`);
  if (dpi && dpi < 150) {
    console.log('Varning: under 150 dpi blir trycket suddigt i A3. Välj en karta med större huvudfil, eller tryck i A4.');
    // The zoom image is rendered from the main file, so it is never sharper than the main file's raster.
    if (!art.source.startsWith('zoombild')) console.log('Zoombilden är gjord ur samma fil och hjälper inte (--zoom).');
  }
  console.log(`Klar: ${outPath}`);
}

main().catch((err) => {
  console.error(`Failed: ${err.message}`);
  process.exit(1);
});
