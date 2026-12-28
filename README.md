# Deploy Axiom website

Permanent zero-cost static homepage for Deploy Axiom.

## Product

The 2026-10-30 remake follows the approved copy decks: a locked outcome headline, three linked proof observations, three stories, limits before method, founder, findings, and a local brief composer with an email handoff. Field Report 02 lives at `/field-reports/insurance-client-care/` and is listed in Notes. The site has no hosted lead form, paid service, external font or autoplay video. Visits are counted without cookies by Cloudflare Web Analytics. The only thing stored is a record of crawlers that ignore `robots.txt` and enter the decoy at `/stacks/` (`netlify/functions/stacks.mjs`). `DESIGN.md` is the current visual and interaction contract; production publication remains separately gated.

The expired September 2026 two-business evaluation is preserved at `/archive/two-business-evaluation-2026-09/` as a closed, `noindex` historical page. The legacy application function stays server-closed with HTTP 410. The signed Meta webhook remains at `/api/meta/webhook`.

## Axiōma terminal design (A230)

The homepage is the Axiōma terminal design: night palette, IBM Plex Mono / Geist / Cormorant Garamond (self-hosted, OFL), a plain-English hero panel and the draggable medallion story (`assets/axioma/`, source in `src/axioma/`). Inner pages keep their copy and load `assets/axioma/pages.css` after `firm.css`. `DESIGN.md` is the contract.

## Local verification

Requirements: Node.js and Netlify CLI (for the Netlify build verification). Browser tests use the pinned Playwright dev dependency; on a new machine run `npx playwright install chromium` after `npm ci`. They start and close their own loopback server and isolated headless browser. Netlify must be linked locally (`env -u NETLIFY_AUTH_TOKEN netlify link --id 09b62ef8-0282-4024-9302-050c078af0e3`) before `npm run build`; linking is not a deploy.

```sh
npm ci
npm test
npm run build
npm run test:browser
# Optional: write full-page 1440px/390px screenshots to an explicit directory.
SCREENSHOT_DIR=/absolute/path/to/preview npm run test:browser
# Exercise an already-created draft (never production) with the same tests.
PREVIEW_URL=https://DRAFT--axiom-deploy.netlify.app npm run test:browser
```

The build command is declared in `netlify.toml` and copies the homepage, success page, archive, robots, sitemap, favicon, and PNG social image into `dist/`. Legacy campaign media remains in source/release history but is not copied to the permanent homepage payload. Netlify discovers functions in `netlify/functions` from the same config.

Do not deploy or push from this repository without separate approval.

## Known limits

- `npm test` checks the source files. It does not prove what the live site serves.
- `/stacks/` can't tell a rule-breaking crawler from a person who opens the address on purpose. Both are recorded.

## Licence and security

The text, design and marks are not licensed for reuse. Bundled fonts and vendor files keep their own
licences, which sit beside them. Report a security problem privately: see [SECURITY.md](SECURITY.md).
