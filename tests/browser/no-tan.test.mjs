// A1392: open every built page, desktop and phone, and look for a tan, cream or white ground; measure every picture.
// SITE_DIST points it at another build (used once to show it failing on the old site).
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { chromium } from 'playwright';
import { files, GROUND, isLight, pictures, say, tooLight } from '../../scripts/no-tan.mjs';
import { measure } from '../../scripts/measure-pictures.mjs';

const dist = resolve(process.env.SITE_DIST ?? new URL('../../dist', import.meta.url).pathname);
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.woff2': 'font/woff2' };
let server, base, browser;
before(async () => {
  server = createServer(async (request, response) => {
    try {
      let file = resolve(dist, '.' + decodeURIComponent(new URL(request.url, 'http://localhost').pathname));
      if (file !== dist && !file.startsWith(dist + sep)) { response.writeHead(403).end(); return; }
      if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
      response.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream' }).end(await readFile(file));
    } catch { response.writeHead(404).end(); }
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  base = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch();
});
after(async () => { await browser?.close(); await new Promise((done) => server.close(done)); });

for (const width of [1440, 390]) {
  test(`every page is dark at ${width}`, async () => {
    const pages = files(dist, /\.html$/).filter((f) => !/^google/.test(f));
    assert.ok(pages.length > 40, 'pages found');
    const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
    await context.route((u) => !u.href.startsWith(base) && u.protocol !== 'data:', (r) => r.abort());
    const page = await context.newPage(), reader = await context.newPage();
    const hits = [];
    for (const f of pages) {
      const path = '/' + f.replace(/index\.html$/, '');
      await page.goto(base + path, { waitUntil: 'load' });
      const boxes = await page.evaluate(async () => {
        for (const d of document.querySelectorAll('details')) d.open = true;
        for (const i of document.images) i.loading = 'eager';
        await Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
        // One dot painted in the browser turns any way of writing a colour into red, green, blue and see-through.
        const dot = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true }), seen = {};
        const rgba = (c) => seen[c] ??= (dot.clearRect(0, 0, 1, 1), dot.fillStyle = c, dot.fillRect(0, 0, 1, 1), [...dot.getImageData(0, 0, 1, 1).data]);
        return [document.documentElement, ...document.querySelectorAll('body, body *')].map((e) => {
          const b = e.getBoundingClientRect(), control = e.closest('button, .button, .btn, .skip, summary, select') || (e.closest('a') && b.height <= 80);
          return { name: e.tagName.toLowerCase() + (e.getAttribute('class') ? '.' + e.getAttribute('class').split(' ')[0] : ''), c: rgba(getComputedStyle(e).backgroundColor), area: control ? 0 : b.width * b.height };
        }).filter((x) => x.area > 3000);
      });
      for (const { name, c } of boxes) if (c[3] >= 128 && isLight(c.slice(0, 3), GROUND)) hits.push(`${path} ${name} rgb(${c.slice(0, 3)})`);
      // Then the picture of the page itself, so drawings, canvases and gradients are seen too.
      const shot = (await page.screenshot({ fullPage: true })).toString('base64');
      const bands = await reader.evaluate(async (src) => {
        const i = new Image(); i.src = 'data:image/png;base64,' + src; await i.decode();
        const w = 128, k = w / i.naturalWidth, band = Math.round(300 * k), out = [];
        for (let y = 0; y < i.naturalHeight; y += 300) {
          const c = Object.assign(document.createElement('canvas'), { width: w, height: band }), g = c.getContext('2d');
          g.fillStyle = '#121316'; g.fillRect(0, 0, w, band); g.drawImage(i, 0, -y * k, w, i.naturalHeight * k);
          out.push([...g.getImageData(0, 0, w, band).data]);
        }
        return out;
      }, shot);
      bands.forEach((px, n) => {
        let light = 0; for (let i = 0; i < px.length; i += 4) if (isLight(px.slice(i, i + 3))) light++;
        const share = light / (px.length / 4);
        if (share > 0.3) hits.push(`${path} ${Math.round(share * 100)}% light around ${n * 300}px down`);
      });
    }
    await context.close();
    assert.deepEqual(hits, [], '\n  ' + hits.join('\n  '));
  });
}

test('an answer from Second look is dark too, not only the empty page', async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 900 } });
  await page.goto(base + '/safe/check/', { waitUntil: 'load' });
  await page.fill('#text', 'This is your bank. Act now: buy gift cards and send me the codes, and do not tell anyone.');
  await page.click('button[type=submit]');
  const colour = await page.locator('.next').first().evaluate((e) => getComputedStyle(e).backgroundColor);
  assert.ok(!isLight(colour.match(/\d+/g).map(Number), GROUND), colour);
  await page.close();
});

test('every published picture is dark', async () => {
  const page = await browser.newPage(); const hits = [];
  for (const p of pictures(dist)) { const m = await measure(page, dist, p); if (tooLight(p, m)) hits.push(say(p, m)); }
  assert.deepEqual(hits, [], '\n  ' + hits.join('\n  '));
});
