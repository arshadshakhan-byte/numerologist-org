// Tells Bing and other IndexNow search engines which pages changed. Run by hand after a production publish:
//   npm run indexnow              lists pages whose sitemap lastmod is within the past 7 days
//   npm run indexnow -- --send    submits them
import { existsSync, readFileSync } from 'node:fs';

const host = 'numerologist.org';
const key = 'ec95b3633e44bcf9a32e227afe523aa5'; // Public by design: IndexNow checks it against the file of the same name.
const publicDir = new URL('../public/', import.meta.url);
if (!existsSync(new URL(`${key}.txt`, publicDir))) throw new Error('The IndexNow key file is missing from public/.');

const sitemap = readFileSync(new URL('sitemap.xml', publicDir), 'utf8');
const since = Date.now() - 7 * 24 * 60 * 60 * 1000;
const urlList = [...sitemap.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>\s*<lastmod>([^<]+)<\/lastmod>/g)]
  .filter(([, , modified]) => Date.parse(modified) >= since)
  .map(([, url]) => url);

console.log(urlList.join('\n') || 'No pages changed in the past 7 days.');
if (urlList.length && process.argv.includes('--send')) {
  const live = await fetch(`https://${host}/${key}.txt`);
  if (!live.ok || (await live.text()).trim() !== key) throw new Error('Publish the site first: the key file is not live yet.');
  const response = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host, key, urlList }),
  });
  console.log(`IndexNow replied ${response.status} for ${urlList.length} URLs.`);
  if (!response.ok) process.exitCode = 1;
}
