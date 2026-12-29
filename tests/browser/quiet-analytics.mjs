// Loaded before the browser tests (npm run test:browser). Cloudflare's visit counter refuses a page served from this
// computer and logs a console error at a random moment, which failed tests that have nothing to do with it.
// It is answered here with an empty script. tests/web-analytics.test.mjs still checks the real tag on every page.
import { chromium, webkit } from 'playwright';
const COUNTER = /^https:\/\/(static\.)?cloudflareinsights\.com\//;
const answer = (route) => route.fulfill({ status: 200, contentType: 'text/javascript', body: '' });
for (const engine of [chromium, webkit]) {
  const launch = engine.launch.bind(engine);
  engine.launch = async (...args) => {
    const browser = await launch(...args);
    for (const make of ['newContext', 'newPage']) {
      const real = browser[make].bind(browser);
      browser[make] = async (...options) => { const it = await real(...options); await it.route(COUNTER, answer); return it; };
    }
    return browser;
  };
}
