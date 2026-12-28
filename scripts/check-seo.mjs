import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const origin = 'https://numerologist.org';
const root = fileURLToPath(new URL('../public/', import.meta.url));
const read = (file) => readFileSync(join(root, file), 'utf8');
const issues = [];
const indexPages = new Map();
const htmlFiles = new Map();
const titles = new Map();
const descriptions = new Map();
const sitemap = read('sitemap.xml');
const locations = [...sitemap.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map((match) => match[1]);
const listed = new Set(locations);
const attributes = (tag) => new Map(
  [...tag.matchAll(/\s([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)]
    .map(([, name, doubleQuoted, singleQuoted, unquoted]) => [name.toLowerCase(), doubleQuoted ?? singleQuoted ?? unquoted])
);

if (locations.length !== listed.size) issues.push('Sitemap lists duplicate URLs');
if (!read('robots.txt').split(/\r?\n/).includes(`Sitemap: ${origin}/sitemap.xml`)) {
  issues.push('robots.txt does not name the production sitemap');
}

const squash = (text) => text.replace(/\s+/g, '');
const plainText = (html) => squash(html
  .replace(/<(script|style)\b[\s\S]*?<\/\1>/g, '')
  .replace(/<[^>]+>/g, '')
  .replaceAll('&nbsp;', ' ').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"').replaceAll('&#39;', "'").replaceAll('&amp;', '&'));

function uniqueValue(seen, value, label, path) {
  if (!value) issues.push(`${path}: missing ${label}`);
  else if (seen.has(value)) issues.push(`${path}: duplicate ${label} with ${seen.get(value)}`);
  else seen.set(value, path);
}

for (const file of readdirSync(root, { recursive: true }).filter((name) => name.endsWith('.html'))) {
  const html = read(file);
  if (/^google[\da-f]+\.html$/.test(file) && html.trim() === `google-site-verification: ${file}`) continue;
  const path = `/${file.replace(/(^|\/)index\.html$/, '$1')}`;
  const page = { html, path, ids: new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1])), links: [] };
  htmlFiles.set(`/${file}`, page);
  htmlFiles.set(path, page);
  if (file === 'message-sent.html') htmlFiles.set('/message-sent', page);
  const noindex = [...html.matchAll(/<meta\b[^>]*>/gi)].map(([tag]) => attributes(tag)).some((meta) => {
    const name = meta.get('name')?.toLowerCase();
    const directives = meta.get('content')?.toLowerCase().split(/[\s,]+/) ?? [];
    return (name === 'robots' || name === 'googlebot') && (directives.includes('noindex') || directives.includes('none'));
  });
  const utilityPage = file === '404.html' || file === 'message-sent.html';
  if (utilityPage && !noindex) issues.push(`${path}: utility page must remain noindex`);
  if (!utilityPage) {
    if (noindex) issues.push(`${path}: public content must not be noindex`);
    const canonicals = [...html.matchAll(/<link\b[^>]*>/gi)]
      .map(([tag]) => attributes(tag))
      .filter((link) => link.get('rel')?.toLowerCase().split(/\s+/).includes('canonical'))
      .map((link) => link.get('href'));
    const canonical = origin + path;
    if (canonicals.length !== 1 || canonicals[0] !== canonical) issues.push(`${path}: expected one canonical pointing to ${canonical}`);
    if (!listed.has(canonical)) issues.push(`${path}: missing from sitemap`);
    uniqueValue(titles, html.match(/<title>([^<]+)<\/title>/)?.[1].trim(), 'title', path);
    uniqueValue(descriptions, html.match(/<meta\s+name="description"\s+content="([^"]+)"/)?.[1].trim(), 'description', path);
    indexPages.set(path, page);
  }
  const visible = plainText(html);
  const types = new Set();
  for (const [, data] of html.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try {
      const parsed = JSON.parse(data);
      for (const node of parsed['@graph'] ?? [parsed]) {
        types.add(node['@type']);
        if (node['@type'] !== 'FAQPage') continue;
        for (const { name, acceptedAnswer } of node.mainEntity) {
          if (!visible.includes(squash(name)) || !visible.includes(squash(acceptedAnswer.text))) {
            issues.push(`${path}: FAQ markup differs from the visible answer to "${name}"`);
          }
        }
      }
    } catch {
      issues.push(`${path}: invalid JSON-LD`);
    }
  }
  if (!utilityPage && path !== '/' && !types.has('BreadcrumbList')) issues.push(`${path}: missing breadcrumb markup`);
  if (path === '/' && !types.has('Organization')) issues.push('/: missing Organization markup');
}

for (const location of listed) {
  if (!location.startsWith(`${origin}/`) || !indexPages.has(location.slice(origin.length))) {
    issues.push(`Sitemap URL does not match an indexable page: ${location}`);
  }
}

for (const page of new Set(htmlFiles.values())) {
  for (const [, href] of page.html.matchAll(/<a\b[^>]*?\shref="([^"]+)"/g)) {
    try {
      const target = new URL(href.replaceAll('&amp;', '&'), origin + page.path);
      if (target.origin !== origin) continue;
      const path = decodeURIComponent(target.pathname);
      const destination = htmlFiles.get(path) || htmlFiles.get(`${path}/`);
      if (destination) {
        if (target.hash && !destination.ids.has(decodeURIComponent(target.hash.slice(1)))) {
          issues.push(`${page.path}: missing anchor ${href}`);
        }
        page.links.push(destination.path);
      } else {
        const asset = resolve(root, `.${path}`);
        if (!asset.startsWith(root) || !existsSync(asset)) issues.push(`${page.path}: missing link target ${href}`);
      }
    } catch {
      issues.push(`${page.path}: invalid link ${href}`);
    }
  }
}

for (const [url] of read('llms.txt').matchAll(/https:\/\/numerologist\.org\/[^\s)]*/g)) {
  const { pathname, hash } = new URL(url);
  const page = indexPages.get(pathname);
  if (!page || (hash && !page.ids.has(hash.slice(1)))) issues.push(`llms.txt: missing page ${url}`);
}
for (const path of indexPages.keys()) {
  if (path !== '/' && !read('llms.txt').includes(`${origin}${path})`)) issues.push(`${path}: missing from llms.txt`);
}

const reachable = new Set(['/']);
for (const path of reachable) {
  for (const next of indexPages.get(path)?.links || []) {
    if (indexPages.has(next)) reachable.add(next);
  }
}
for (const path of indexPages.keys()) {
  if (!reachable.has(path)) issues.push(`${path}: not reachable through HTML links from the homepage`);
}

if (issues.length) {
  console.error(issues.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`SEO checks passed for ${indexPages.size} indexable pages.`);
}
