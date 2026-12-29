// npm run tan: measure how light every picture on the site is and write tests/fixtures/pictures.json.
// Refuses to write when a picture has a tan, cream or white ground. Run it after adding or changing a picture.
import { chromium } from 'playwright';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { hash, isPaper, pictures, say, tooLight } from './no-tan.mjs';
import { isMoving } from '../safe/lib/photo.js';

// light: share of the picture that is light. solid: share of its 32 x 32 squares that are light nearly all over.
export async function measure(page, root, path) {
  const data = readFileSync(join(root, path)), ext = path.split('.').pop().toLowerCase();
  const type = { jpg: 'jpeg', svg: 'svg+xml' }[ext] ?? ext;
  const px = await page.evaluate(async (src) => {
    const i = new Image(); i.src = src; await i.decode();
    const c = Object.assign(document.createElement('canvas'), { width: 256, height: 256 }), g = c.getContext('2d');
    g.fillStyle = '#121316'; g.fillRect(0, 0, 256, 256); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, 256, 256);
    return [...g.getImageData(0, 0, 256, 256).data];
  }, `data:image/${type};base64,${data.toString('base64')}`);
  const squares = new Uint8Array(1024); let light = 0;
  for (let i = 0; i < 65536; i++) if (isPaper(px.slice(i * 4, i * 4 + 3))) { light++; squares[(i >> 11) * 32 + ((i & 255) >> 3)]++; }
  return { light: +(light / 65536).toFixed(3), solid: +(squares.filter((n) => n >= 56).length / 1024).toFixed(3), ...(isMoving(new Uint8Array(data)) ? { moving: true } : {}) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = process.env.SITE_ROOT ?? fileURLToPath(new URL('../', import.meta.url));
  const browser = await chromium.launch(); const page = await browser.newPage();
  const out = {}; let bad = 0;
  for (const path of pictures(root)) {
    const m = await measure(page, root, path);
    if (tooLight(path, m)) bad++;
    console.log(`${tooLight(path, m) ? 'TAN  ' : 'dark '} ${say(path, m)}`);
    out[path] = { sha256: hash(join(root, path)), ...m };
  }
  await browser.close();
  if (bad) { console.log(`${bad} pictures have a light ground. Nothing written.`); process.exit(1); }
  if (!process.env.SITE_ROOT) writeFileSync(new URL('../tests/fixtures/pictures.json', import.meta.url), JSON.stringify(out, null, 2) + '\n');
}
