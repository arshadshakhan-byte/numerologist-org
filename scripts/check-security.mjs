import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// The Content-Security-Policy blocks inline code it does not know, so an
// unlisted inline script or handler would silently stop working in production.
const root = fileURLToPath(new URL('../public/', import.meta.url));
const policy = readFileSync(join(root, '_headers'), 'utf8').match(/Content-Security-Policy: (.*)/)?.[1] ?? '';
const scripts = policy.split(';').map((part) => part.trim()).find((part) => part.startsWith('script-src ')) ?? '';
const issues = [];

if (!scripts) issues.push('_headers: missing script-src');
if (/'unsafe-(inline|eval)'/.test(scripts)) issues.push('_headers: script-src must not allow unsafe-inline or unsafe-eval');

for (const file of readdirSync(root, { recursive: true }).filter((name) => name.endsWith('.html'))) {
  const html = readFileSync(join(root, file), 'utf8');
  for (const [, attributes, code] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
    if (/\ssrc=/.test(attributes) || attributes.includes('application/ld+json')) continue;
    const hash = createHash('sha256').update(code).digest('base64');
    if (!scripts.includes(`'sha256-${hash}'`)) issues.push(`${file}: inline script is blocked; move it to a .js file`);
  }
  const markup = html.replace(/<script\b[\s\S]*?<\/script>/g, '');
  if (/<[a-z][^>]*\son[a-z]+\s*=/i.test(markup)) issues.push(`${file}: inline event handler is blocked; use addEventListener`);
  if (/href="\s*javascript:/i.test(markup)) issues.push(`${file}: javascript: link is blocked`);
}

if (issues.length) {
  console.error(issues.join('\n'));
  process.exitCode = 1;
} else {
  console.log('Security checks passed.');
}
