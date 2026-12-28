# Project Guide

- Netlify serves `public/` directly without a frontend build command. `netlify/server/index.ts` handles only `/api/visitor-stats`.
- `public/index.html` contains the page, inline chart artwork, and client-side calculator logic. `public/editorial.css` defines the almanac theme and responsive layouts.
- `public/robots.txt` and `public/sitemap.xml` come from the supplied deployment ZIP. Keep their canonical URLs aligned with the public domain.
- Birth dates and names stay in the browser. The PayPal link is an external handoff, not a payment integration managed by the site.
- The contact form is a static Netlify Form that submits natively to `/message-sent`. Netlify handles submissions and confirmation without JavaScript.
- `db/schema.ts` defines the country-level counters in Netlify Database. Generate matching Drizzle migrations in `netlify/database/migrations/` for schema changes. The counter does not store raw IPs or visitor identifiers.
- Long-form guides live in `public/<slug>/index.html` and share the `.guide-*` styles in `public/editorial.css`. `/numerology-guides/` is the library hub. When you add a guide, include `/visitor-stats.js` before `</body>` so its readers’ countries are recorded, list it on the hub and in `public/sitemap.xml`, and link to it only after the page exists.
