// tools/live_headers.mjs <baseUrl> [outFile] — records what the public host really sends (real Chrome through puppeteer-core).
// For pages, assets, the 404 answer and the http:// address it prints status, redirect chain and the security headers;
// it also lists the cookies the host set and shows whether /assets/ is a directory listing. Output is saved as evidence.
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { launchBrowser, newPage } from '../tests/helpers/browser.mjs';

const base = (process.argv[2] || '').replace(/\/+$/, '');
if (!/^https:\/\//.test(base)) { console.error('usage: node tools/live_headers.mjs https://site.example [outFile]'); process.exit(2); }
const outFile = resolve(process.argv[3] || 'evidence/live/headers.txt');
const WANT = ['content-security-policy', 'x-content-type-options', 'referrer-policy', 'permissions-policy', 'strict-transport-security',
  'cache-control', 'content-type', 'content-language', 'server', 'location', 'set-cookie'];
const lines = [];
const say = (s = '') => { lines.push(s); console.log(s); };

const browser = await launchBrowser();
try {
  const page = await newPage(browser);
  const show = async (label, url) => {
    say(`## ${label}\nrequested: ${url}`);
    let response;
    try { response = await page.goto(url, { waitUntil: 'load', timeout: 45000 }); } catch (e) { say(`error: ${e.message}`); say(); return null; }
    const chain = response.request().redirectChain().map((r) => `${r.response()?.status()} ${r.url()}`);
    say(`final: ${page.url()}`);
    say(`redirect chain before the final answer: ${chain.length ? chain.join('  ->  ') : 'none'}`);
    say(`status: ${response.status()}`);
    const h = response.headers();
    for (const k of WANT) if (h[k]) say(`${k}: ${h[k]}`);
    for (const k of WANT) if (!h[k] && !['location', 'set-cookie', 'strict-transport-security'].includes(k)) say(`${k}: (absent)`);
    if (!h['strict-transport-security']) say('strict-transport-security: (absent)');
    say();
    return response;
  };
  {
    const httpUrl = base.replace(/^https:/, 'http:') + '/';
    say(`## every response while opening ${httpUrl}, in order`);
    const seen = [];
    const fresh = await newPage(browser);
    fresh.on('response', (r) => { if (r.request().resourceType() === 'document') seen.push(`${r.status()} ${r.url()}${r.headers().location ? `  location: ${r.headers().location}` : ''}`); });
    await fresh.goto(httpUrl, { waitUntil: 'networkidle0', timeout: 45000 }).catch((e) => seen.push(`error: ${e.message}`));
    say(seen.join('\n'));
    say(`final address: ${fresh.url()}\n`);
    await fresh.close();
  }
  await show('http:// address (should redirect to https://)', base.replace(/^https:/, 'http:') + '/');
  await show('home page of the language choice', `${base}/`);
  await show('a content page', `${base}/kk/education/`);
  await show('stylesheet', `${base}/assets/site.css`);
  // a font is downloaded, not displayed, so it is requested with fetch() from a page of the same origin
  await page.goto(`${base}/`, { waitUntil: 'load', timeout: 45000 });
  const font = await page.evaluate(async (u) => { const r = await fetch(u, { cache: 'no-store' }); return { status: r.status, type: r.headers.get('content-type'), cache: r.headers.get('cache-control'), csp: r.headers.get('content-security-policy'), nosniff: r.headers.get('x-content-type-options'), bytes: (await r.arrayBuffer()).byteLength }; }, `${base}/assets/fonts/onest-latin-400-normal.woff2`);
  say(`## font file (fetch from the site's own page)\nrequested: ${base}/assets/fonts/onest-latin-400-normal.woff2\nstatus: ${font.status}\ncontent-type: ${font.type}\ncache-control: ${font.cache}\ncontent-security-policy: ${font.csp}\nx-content-type-options: ${font.nosniff}\nbytes: ${font.bytes}\n`);
  await show('unknown URL (should be 404 with the custom page)', `${base}/zzz-does-not-exist`);
  await show('nested unknown URL', `${base}/kk/nothing/here`);
  const listing = await show('/assets/ (directory listing?)', `${base}/assets/`);
  if (listing) { const body = (await page.content()).slice(0, 400).replace(/\s+/g, ' '); say(`body starts: ${body}`); say(); }
  const cookies = await page.cookies(`${base}/`);
  say('## cookies of the host after the visits (name, httpOnly, secure, session or expiry)');
  say(cookies.length ? cookies.map((c) => `${c.name}  httpOnly=${c.httpOnly}  secure=${c.secure}  ${c.session ? 'session' : `expires=${new Date(c.expires * 1000).toISOString()}`}`).join('\n') : '(none)');
} finally {
  await browser.close();
}
mkdirSync(dirname(outFile), { recursive: true });
writeFileSync(outFile, `${lines.join('\n')}\n`);
console.log(`\nsaved ${outFile}`);
