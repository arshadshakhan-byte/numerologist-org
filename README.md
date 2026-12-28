# Numerologist.org

Numerologist.org is a numerology almanac with a static HTML, CSS, and JavaScript frontend. Netlify Server and Netlify Database power the public readership panel and the Digital Universe plot registry without a frontend build step.

With Node.js 24 and the Netlify CLI, run `npm install` and `netlify dev --port 8889` from the project root. Opening `public/index.html` directly works for the calculators, but the counter and contact form require Netlify services.

Birth dates and names are processed in the browser, without storage. Donations link out to PayPal using the recipient supplied in the original site. The homepage privacy FAQ explains what the calculators, optional AI explanation, readership counter, contact form, and PayPal handoff each use.

The personal chart page combines a printable report with twelve Personal Months beginning in a month and year the visitor selects. It does not store or transmit form inputs, and the print layout omits the visitor’s date and name.

The Personal Day calendar uses a birth month and day without a birth year. It shows the Personal Year, Month, and Day arithmetic for a selected date and can download one month of all-day reflection prompts as an `.ics` file. It calculates and creates the file in the browser. The file contains derived numbers and prompts, not the birthday; a calendar app may sync the imported events.

The Life Path calculator includes an optional AI explanation, read-aloud, and a 3D seal with AR on supported devices. The explanation API accepts only the twelve supported Life Path numbers and uses Netlify AI Gateway; it does not receive a birth date or name. Read Aloud plays prerecorded synthetic narration for the guided Life Path reflection and offers a matching transcript without using a microphone or an external audio service at runtime. The separate AI explanation is text-only. The site loads the pinned model viewer only when a visitor opens the 3D preview. The committed seal assets can be regenerated with `node scripts/make-life-path-models.mjs`; no frontend build is needed.

To regenerate the guided MP3s on Linux, install `kokoro-js@1.2.1` and `@ffmpeg-installer/linux-x64@4.1.0` in a separate directory with `npm install --ignore-scripts`, then run `VOICE_TOOLS_DIR=/path/to/tools node scripts/make-life-path-audio.mjs`. The script uses the open-weight Kokoro model with the `af_bella` voice, adds pauses between sections, and softens the audio mix. The wording matches the on-site transcripts. The model, generation dependencies, and original WAVs are not deployed.

The homepage face scan stays locked until the visitor ticks the consent box. A completed scan posts the photo and results to `/api/face-scan`, which emails them, with the photo attached, through the owner’s own mailbox. The server keeps no copy, so a scan whose email fails is not recoverable. It needs `SMTP_HOST`, `SMTP_USER`, and `SMTP_PASSWORD` (port 587 with TLS, unless `SMTP_PORT` is set). Emails go to `SMTP_USER`.

Contact messages are collected in the Netlify project’s Forms dashboard after deployment. The homepage confirms successful submissions in place and preserves the draft if a submission fails. The static site does not send its own email notifications.

The Numerology Digital Universe is a free preview marketplace at `/digital-universe/`. The registry at `/api/digital-universe` records one claim per plot and stores only the plot ID, reference, and issue date. Territory and certificate-holder names are used only in the browser to generate a printable or downloadable certificate. Claims are symbolic and do not involve checkout or payment.

The homepage shows a shared Universal Day number from the reader’s local date (`public/daily-number.js`) and can save a Life Path result as an image without the birth date (`public/result-card.js`). The guide library is filtered in the browser by `public/library-search.js`.

`/january-2027-numerology/`, `/february-2027-numerology/`, `/march-2027-numerology/`, and `/lunar-new-year-2027-numerology/` are dated guides, and `/personal-year-1/` to `/personal-year-9/` list the birthdays for 2027. The homepage’s “New in the almanac” cards and daily-number link point to them, so replace those links when the dates pass.

Google Tag Manager loads Google Analytics on every page except `/phone-number-numerology/`. Its Google tag has automatic detection of emails, phone numbers, and addresses turned on, which would conflict with that calculator’s privacy promise.

## Search visibility

`https://numerologist.org/` is the intended production origin. Before requesting indexing, make sure the custom domain resolves to the published Netlify site and that signed-out visitors can access it. Then verify the domain in Google Search Console, submit `https://numerologist.org/sitemap.xml`, and request indexing for the homepage and `/life-path-number/` through URL Inspection. If the production domain changes, update the HTML canonical URLs, social metadata, `public/robots.txt`, and `public/sitemap.xml` together.

Run `npm run check:security` after changing scripts or `public/_headers`; it finds inline code that the Content-Security-Policy would block.

Run `npm run check:seo` before publishing changes to public pages. It checks canonicals, sitemap coverage, unique titles and descriptions, JSON-LD syntax, and internal links, including whether every indexable page is reachable from the homepage. It does not check Google’s index or predict rankings.

After a production publish, `npm run indexnow` lists pages changed in the past seven days, and `npm run indexnow -- --send` submits them to Bing and other IndexNow search engines. `public/robots.txt` allows all search and AI crawlers. `public/llms.txt` is a plain-text index for AI tools that choose to read it; Google says it doesn’t use the file.

**First 90 days after publication**

- **Days 1–30: Establish a baseline.** In Search Console, inspect the guide library, Life Path calculator, name calculator, and Birthday Number guide, and check the selected canonical and indexing status. Record a 28-day baseline for clicks, impressions, and CTR by landing page, query, and country; separate brand queries from topic queries. Treat average position as a diagnostic, not the success metric.
- **Days 31–60: Improve proven pages.** Compare equal 28-day periods. Prioritize existing pages with useful non-brand impressions and a mismatch between the query and the page’s title, opening answer, or examples. Improve those pages before creating competing URLs. Share the existing worksheet and calculator with relevant educators, newsletters, and podcast hosts when they fit the audience; don’t buy links, trade links for coverage, or mass-publish near-duplicate pages.
- **Days 61–90: Choose a localization pilot from evidence.** Use persistent country and query patterns plus reader feedback to identify a language need; country does not itself establish language. Translate a small set of complete, useful pages with fluent review of names and date examples. Only add reciprocal `hreflang` when the real equivalents are live and self-canonical. Do not create country copies of identical English pages or force redirects based on IP. Compare the pilot’s indexing, relevant impressions, and clicks with the baseline before expanding.

See Google’s [SEO Starter Guide](https://developers.google.com/search/docs/fundamentals/seo-starter-guide), [people-first content guidance](https://developers.google.com/search/docs/fundamentals/creating-helpful-content), [spam policies](https://developers.google.com/search/docs/essentials/spam-policies), [localized version documentation](https://developers.google.com/search/docs/specialty/international/localized-versions), and [Search Console Performance report](https://support.google.com/webmasters/answer/7576553).

The readership panel uses aggregate page visits and Netlify’s approximate country codes. Every content page records a visit through `public/visitor-stats.js`, and the homepage also lists the countries, refreshing every 30 seconds while the tab is visible. Every recorded country is listed alphabetically except those in `hiddenCountries` in `netlify/server/index.ts`, and visit counts are not exposed. The counter does not set cookies and skips recording if the browser signals Global Privacy Control or Do Not Track.
