// tools/verify_live.mjs <baseUrl> <hashList> [outFile] — is the public site byte-for-byte the tagged build?
// <hashList> is the output of   (cd dist && find . -type f | LC_ALL=C sort | xargs shasum -a 256)   for the release build.
// Real Chrome fetches every file from the public address (from a page of the same origin, so that the host's browser check is
// passed), hashes the bytes with SHA-256 and compares. .htaccess is not served to visitors and is therefore not compared;
// its effect is shown by the security headers (tools/live_headers.mjs).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { launchBrowser, newPage } from '../tests/helpers/browser.mjs';

const base = (process.argv[2] || '').replace(/\/+$/, '');
const listFile = process.argv[3];
if (!/^https:\/\//.test(base) || !listFile) { console.error('usage: node tools/verify_live.mjs https://site.example hashlist.txt [outFile]'); process.exit(2); }
const outFile = resolve(process.argv[4] || 'evidence/live/verify_live.txt');
const expected = readFileSync(listFile, 'utf8').trim().split('\n').map((l) => { const [hash, path] = l.split(/\s+/); return { hash, path: path.replace(/^\.\//, '') }; });
const urlOf = (p) => (p === 'index.html' ? '/' : p.endsWith('/index.html') ? `/${p.slice(0, -'index.html'.length)}` : `/${p}`);

const browser = await launchBrowser();
const lines = [];
let same = 0; let different = 0; let skipped = 0;
try {
  const page = await newPage(browser);
  await page.goto(`${base}/`, { waitUntil: 'load', timeout: 45000 });
  for (const { hash, path } of expected) {
    if (path === '.htaccess') { lines.push(`SKIP  ${path}  (not served to visitors)`); skipped += 1; continue; }
    const url = base + urlOf(path);
    const got = await page.evaluate(async (u) => {
      const r = await fetch(u, { cache: 'no-store' });
      const buf = await r.arrayBuffer();
      const digest = await crypto.subtle.digest('SHA-256', buf);
      return { status: r.status, bytes: buf.byteLength, sha: [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('') };
    }, url);
    const ok = got.sha === hash;
    if (ok) same += 1; else different += 1;
    lines.push(`${ok ? 'SAME ' : 'DIFF '} ${path}  ${got.status}  ${got.bytes} bytes  ${ok ? '' : `expected ${hash} got ${got.sha}`}`);
    console.log(lines[lines.length - 1]);
  }
} finally {
  await browser.close();
}
const summary = `files in the release list: ${expected.length}; compared: ${same + different}; identical: ${same}; different: ${different}; not compared: ${skipped}`;
console.log(summary);
mkdirSync(dirname(outFile), { recursive: true });
writeFileSync(outFile, `${summary}\nbase: ${base}\n${lines.join('\n')}\n`);
process.exit(different === 0 ? 0 : 1);
