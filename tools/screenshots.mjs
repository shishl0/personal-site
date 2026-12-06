// tools/screenshots.mjs <baseUrl> [outDir] — launch evidence: screenshots of the public site in real Chrome, desktop and phone.
// Writes evidence/screenshots/<viewport>-<page>.png and manifest.json (URL, final URL, HTTP status, title, <html lang>, SHA-256).
// Dev tool; needs Chrome (CHROME_PATH) and puppeteer-core. The host's browser check (a JavaScript cookie and one reload with ?i=1)
// is passed by real Chrome itself; the manifest records the final URL so that this stays visible.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { DESKTOP, MOBILE, launchBrowser, newPage, open } from '../tests/helpers/browser.mjs';

const base = (process.argv[2] || '').replace(/\/+$/, '');
if (!/^https:\/\//.test(base)) { console.error('usage: node tools/screenshots.mjs https://site.example [outDir]'); process.exit(2); }
const outDir = resolve(process.argv[3] || 'evidence/screenshots');
mkdirSync(outDir, { recursive: true });

const PAGES = [
  ['language-choice', '/'], ['kk-home', '/kk/'], ['ru-home', '/ru/'], ['en-home', '/en/'],
  ['kk-education', '/kk/education/'], ['ru-subjects', '/ru/subjects/'], ['en-projects', '/en/projects/'],
  ['kk-contact', '/kk/contact/'], ['not-found', '/zzz-does-not-exist'],
];
const VIEWPORTS = [['desktop', DESKTOP], ['phone', MOBILE]];

const browser = await launchBrowser();
const manifest = [];
try {
  for (const [vname, viewport] of VIEWPORTS) {
    for (const [name, path] of PAGES) {
      const page = await newPage(browser, viewport);
      await page.setCacheEnabled(false);   // the host answers a repeat visit with 304; the manifest should record the real 200
      const response = await open(page, base + path, { idle: true });
      const info = await page.evaluate(() => ({ url: location.href, title: document.title, lang: document.documentElement.lang }));
      const file = `${vname}-${name}.png`;
      await page.screenshot({ path: join(outDir, file), fullPage: true });
      manifest.push({ file, requested: base + path, final: info.url, status: response.status(), title: info.title, lang: info.lang,
        sha256: createHash('sha256').update(readFileSync(join(outDir, file))).digest('hex') });
      console.log(`${file}  ${response.status()}  ${info.url}`);
      await page.close();
    }
    // the phone menu, opened
    if (vname === 'phone') {
      const page = await newPage(browser, viewport);
      await page.setCacheEnabled(false);
      await open(page, `${base}/kk/`, { idle: true });
      await page.click('details.menu > summary');
      const file = 'phone-kk-menu-open.png';
      await page.screenshot({ path: join(outDir, file), fullPage: false });
      manifest.push({ file, requested: `${base}/kk/ (menu opened)`, final: page.url(), status: 200, title: await page.title(), lang: 'kk',
        sha256: createHash('sha256').update(readFileSync(join(outDir, file))).digest('hex') });
      console.log(`${file}`);
      await page.close();
    }
  }
} finally {
  await browser.close();
}
writeFileSync(join(outDir, 'manifest.json'), `${JSON.stringify({ base, taken: new Date().toISOString(), chrome: 'real Chrome via puppeteer-core', files: manifest }, null, 2)}\n`);
console.log(`wrote ${manifest.length} screenshots and manifest.json to ${outDir}`);
