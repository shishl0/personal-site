// scripts/build/site_writer.mjs — SiteWriter: writes dist/ (pages, stylesheet, fonts, favicon, .htaccess) and checks the result.
// Exports: writeSite(files) -> { fontBytes }; verifyOutput(files, fontBytes) -> { problems, heaviest };
// PAGE_WEIGHT_LIMIT, the page weight limit in bytes (NFR-06).

import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { BuildError, DIST, ROOT } from './shared.mjs';

export const PAGE_WEIGHT_LIMIT = 200 * 1024;                   // NFR-06

const FAVICON_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="#10303A"/>'
  + '<path d="M3 25 L11 15 L16 20 L22 8 L29 25" fill="none" stroke="#F5F8F9" stroke-width="2.5" stroke-linejoin="round"/>'
  + '<circle cx="22" cy="8" r="3" fill="#E0A526"/></svg>\n';

function listFonts() {
  const dir = join(ROOT, 'assets', 'fonts');
  if (!existsSync(dir)) throw new BuildError('assets/fonts/ is missing');
  const names = readdirSync(dir).sort();
  const fonts = names.filter((n) => n.endsWith('.woff2'));
  const licences = names.filter((n) => /^LICENSE/i.test(n));
  if (fonts.length === 0) throw new BuildError('assets/fonts/ contains no .woff2 files');
  if (licences.length === 0) throw new BuildError('assets/fonts/ contains no LICENSE files (the OFL requires shipping them)');
  return { dir, fonts, licences };
}

export function writeSite(files) {
  const { dir, fonts, licences } = listFonts();
  for (const needed of ['src/site.css', 'src/htaccess.txt', 'src/route.svg.html']) {
    if (!existsSync(join(ROOT, needed))) throw new BuildError(`${needed}: file not found`);
  }
  rmSync(DIST, { recursive: true, force: true });
  mkdirSync(join(DIST, 'assets', 'fonts'), { recursive: true });
  for (const [rel, html] of files) {
    mkdirSync(dirname(join(DIST, rel)), { recursive: true });
    writeFileSync(join(DIST, rel), html);
  }
  copyFileSync(join(ROOT, 'src', 'site.css'), join(DIST, 'assets', 'site.css'));
  copyFileSync(join(ROOT, 'src', 'htaccess.txt'), join(DIST, '.htaccess'));
  writeFileSync(join(DIST, 'assets', 'favicon.svg'), FAVICON_SVG);
  for (const name of [...fonts, ...licences]) copyFileSync(join(dir, name), join(DIST, 'assets', 'fonts', name));
  return { fontBytes: fonts.reduce((sum, n) => sum + statSync(join(dir, n)).size, 0) };
}

// Self-check of the output.
export function verifyOutput(files, fontBytes) {
  const problems = [];
  const staticBytes = statSync(join(DIST, 'assets', 'site.css')).size + fontBytes;
  let heaviest = 0;
  for (const [rel, html] of files) {
    const name = rel.replace(/\\/g, '/');
    const bad = (msg) => problems.push(`${name}: ${msg}`);
    const h1s = (html.match(/<h1[\s>]/g) || []).length;
    if (h1s !== 1) bad(`expected exactly one <h1>, found ${h1s}`);
    if (!/^<!doctype html>\n<html lang="(kk|ru|en)">/.test(html)) bad('missing <!doctype html> or <html lang>');
    if (/\sstyle\s*=/i.test(html) || /<style[\s>]/i.test(html)) bad('inline style found (CSP forbids it)');
    if (/<[^>]*\son[a-z]+\s*=/i.test(html)) bad('inline event handler found (CSP forbids it)');
    if (/<script[\s>]/i.test(html)) bad('a <script> element was found; the site ships no JavaScript (C-03)');
    if (/<(link|script|img)\b[^>]*\s(href|src)="(https?:)?\/\//i.test(html.replace(/<link rel="(canonical|alternate)"[^>]*>/g, ''))) bad('third-party resource found');
    if (/\b(?:href|src|action)\s*=\s*"\s*javascript:/i.test(html)) bad('javascript: URL found');
    if (/<(form|iframe|object|embed|video|audio|source)\b/i.test(html)) bad('forbidden element found (form, iframe, object, embed, video, audio, source)');
    if (html.includes('@')) bad('contains an at sign: no e-mail address is published (C-03)');
    for (const m of html.matchAll(/\s(?:href|src)="(\/[^"]*)"/g)) {
      const target = m[1].split('#')[0].split('?')[0];
      if (target.startsWith('//')) continue;
      const file = target.endsWith('/') ? join(DIST, target, 'index.html') : join(DIST, target);
      if (!existsSync(file)) bad(`link or asset '${m[1]}' does not exist in dist/`);
    }
    heaviest = Math.max(heaviest, Buffer.byteLength(html) + staticBytes);
  }
  if (heaviest > PAGE_WEIGHT_LIMIT) problems.push(`page weight upper bound ${(heaviest / 1024).toFixed(1)} KB exceeds ${PAGE_WEIGHT_LIMIT / 1024} KB (NFR-06)`);
  return { problems, heaviest };
}
