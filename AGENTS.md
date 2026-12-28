# Project Guide

- Netlify serves `public/` directly without a frontend build command. `netlify/server/index.ts` handles only `/api/visitor-stats`.
- `public/index.html` contains the page, inline chart artwork, and client-side calculator logic. `public/editorial.css` defines the almanac theme and responsive layouts.
- `public/robots.txt` and `public/sitemap.xml` come from the supplied deployment ZIP. Keep their canonical URLs aligned with the public domain.
- Birth dates and names stay in the browser. The PayPal link is an external handoff, not a payment integration managed by the site.
- The contact form is a static Netlify Form that submits natively to `/message-sent`. Netlify handles submissions and confirmation without JavaScript.
- `db/schema.ts` defines the country-level counters in Netlify Database. Generate matching Drizzle migrations in `netlify/database/migrations/` for schema changes. The counter does not store raw IPs or visitor identifiers.
- `public/number-tools.js` runs the calculators in the Lo Shu, phone number, karmic debt, pinnacle, angel number, stones, and wedding date guides; the arithmetic lives in `public/numerology-math.js`. A form selects its tool with `data-number-tool`. The wedding tool reads its themes from the `day-1` to `day-9` rows of its page’s meanings table.
- `/phone-number-numerology/` deliberately omits Google Tag Manager, because its Google tag auto-detects typed phone numbers. Keep it off that page.
- Every indexable page uses `public/images/share-card.jpg` for its social preview image.
- Long-form guides live in `public/<slug>/index.html` and share the `.guide-*` styles in `public/editorial.css`. `/numerology-guides/` is the library hub. When you add a guide, include `/visitor-stats.js` before `</body>` so its readers’ countries are recorded, list it on the hub and in `public/sitemap.xml`, and link to it only after the page exists.
- `/numerology-stones/` holds the stone library, six stones per number with the lead stone first. Its artwork comes from the symbols in `public/stones.svg`, colored per stone with `--a`, `--b`, and `--c`. The homepage stone shelf repeats each lead stone, so change both together.
- Homepage sections carry one running number in their eyebrow, `01 /` to `15 /`, in page order. The six-link index strip repeats the first six. When a section is added or moved, renumber both and keep the paper and parchment backgrounds alternating. Lists inside a section are not numbered in this style.
- The founder section (`#story`) is one dark `.founder-card` holding four `.founder-chapter` blocks in story order: founder, journey, the domain name, today. They share `--chapter-title`, a 2fr/3fr column grid, and star dividers; it looks the same in both themes.
- Scroll-in motion: the homepage script marks list items `.arrive-wait`, then `.arrive`; the effects live in the Motion block at the end of `public/editorial.css`. Keep new motion inside its `prefers-reduced-motion: no-preference` query, and only hide content that the script has marked.
- Structured data: the homepage defines the Organization (`/#organization`), its founder, and the WebSite (`/#website`). Every other page repeats those `@id`s, has a `BreadcrumbList`, and, if it runs a tool, a `WebApplication`. FAQ markup must match the visible answers; `npm run check:seo` enforces this. Do not add review or rating markup for the homepage testimonials.
- When adding a page, also list it in `public/llms.txt`; `npm run check:seo` fails otherwise.
- The Life Path frequency table on `/life-path-number/` counts every date from 1950 through 2009 with `lifePath()`. Its figures are repeated on the master number, Life Path 4, 6, and 22 pages and in `llms.txt`; recount if the method changes.
- `scripts/indexnow.mjs` submits recently changed pages to Bing. It sends only with `--send`, after a production publish and with the owner’s go-ahead. Keep its key file in `public/`.
