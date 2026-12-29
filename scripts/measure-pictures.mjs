// npm run tan: measure how light every picture on the site is and write tests/fixtures/pictures.json.
// Refuses to write when a picture has a tan, cream or white ground. Run it after adding or changing a picture.
import { chromium } from 'playwright';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { hash, isLight, limitFor, pictures } from './no-tan.mjs';

export async function measure(page, root, path) {
  const type = { png: 'png', jpg: 'jpeg', jpeg: 'jpeg', webp: 'webp', gif: 'gif', avif: 'avif' }[path.split('.').pop().toLowerCase()];
  const px = await page.evaluate(async (src) => {
    const i = new Image(); i.src = src; await i.decode();
    const s = Math.min(1, 200 / Math.max(i.naturalWidth, i.naturalHeight));
    const c = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(i.naturalWidth * s)), height: Math.max(1, Math.round(i.naturalHeight * s)) });
    const g = c.getContext('2d'); g.fillStyle = '#121316'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, c.width, c.height);
    return [...g.getImageData(0, 0, c.width, c.height).data];
  }, `data:image/${type};base64,${readFileSync(join(root, path)).toString('base64')}`);
  let light = 0;
  for (let i = 0; i < px.length; i += 4) if (isLight(px.slice(i, i + 3))) light++;
  return +(light / (px.length / 4)).toFixed(3);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = process.env.SITE_ROOT ?? fileURLToPath(new URL('../', import.meta.url));
  const browser = await chromium.launch(); const page = await browser.newPage();
  const out = {}; let bad = 0;
  for (const path of pictures(root)) {
    const light = await measure(page, root, path);
    if (light > limitFor(path)) { bad++; console.log(`TAN   ${path}  ${Math.round(light * 100)}% light`); } else console.log(`dark  ${path}  ${Math.round(light * 100)}% light`);
    out[path] = { sha256: hash(join(root, path)), light };
  }
  await browser.close();
  if (bad) { console.log(`${bad} pictures have a light ground. Nothing written.`); process.exit(1); }
  if (!process.env.SITE_ROOT) writeFileSync(new URL('../tests/fixtures/pictures.json', import.meta.url), JSON.stringify(out, null, 2) + '\n');
}
