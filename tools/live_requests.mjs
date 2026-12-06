// tools/live_requests.mjs <baseUrl> [outFile] — what a first visit really costs on the public host (real Chrome, empty cache).
// For every page it lists each response in order (status, type, address) and separates
//   - the requests of the site itself (the page, the stylesheet, the fonts), the thing AC-26 / NFR limits at 12, from
//   - the requests of the free host's own "browser check" (/aes.js and the first, script-only answer that reloads the page as ?i=1),
// which are deviation D-01/D-02 in docs/01_requirements.md. The raw numbers are kept so nothing is hidden.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { launchBrowser } from '../tests/helpers/browser.mjs';

const base = (process.argv[2] || '').replace(/\/+$/, '');
if (!/^https:\/\//.test(base)) { console.error('usage: node tools/live_requests.mjs https://site.example [outFile]'); process.exit(2); }
const outFile = resolve(process.argv[3] || 'evidence/live/requests.txt');
const PAGES = ['/', '/kk/', '/ru/', '/en/', '/kk/education/', '/ru/subjects/', '/en/projects/', '/kk/contact/'];
const lines = [];
const say = (s = '') => { lines.push(s); console.log(s); };

const browser = await launchBrowser();
try {
  say(`first visit (fresh browser profile, empty cache, no cookie) to ${base}`);
  say();
  for (const path of PAGES) {
    const ctx = await browser.createBrowserContext();
    const page = await ctx.newPage();
    await page.setViewport({ width: 1280, height: 800 });
    const responses = [];
    page.on('response', (r) => responses.push({ status: r.status(), type: r.request().resourceType(), url: new URL(r.url()), bytes: Number(r.headers()['content-length'] || 0) }));
    await page.goto(base + path, { waitUntil: 'networkidle0', timeout: 60000 });
    const cookies = (await page.cookies(base)).map((c) => c.name);
    await ctx.close();
    const reloaded = (u) => u.search === '' && responses.some((v) => v.url.pathname === u.pathname && v.url.search === '?i=1');
    const hostCheck = responses.filter((r) => r.url.pathname === '/aes.js' || (r.type === 'document' && reloaded(r.url)));
    const own = responses.length - hostCheck.length;
    say(`## ${path}   ${responses.length} responses = ${own} of the site + ${hostCheck.length} of the host's browser check   (cookies set: ${cookies.join(', ') || 'none'})`);
    for (const r of responses) say(`  ${r.status} ${r.type.padEnd(10)} ${r.url.pathname}${r.url.search}${hostCheck.includes(r) ? '   <- host browser check' : ''}`);
    say();
  }
} finally {
  await browser.close();
}
mkdirSync(dirname(outFile), { recursive: true });
writeFileSync(outFile, `${lines.join('\n')}\n`);
console.log(`saved ${outFile}`);
