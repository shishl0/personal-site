// Browser checks shared by tests/browser.test.mjs, tests/a11y.test.mjs and tests/deployed.test.mjs.
// Every function takes a page (or browser) and a base URL, and RETURNS a list of problems (empty = ok), each one naming
// the page, so the same check runs on the local build and on the deployed site.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DESKTOP, MOBILE, languageSelectorItems, newPage, open, visibleLinks, visibleMainNav } from './browser.mjs';
import { loadContent } from './content.mjs';
import { LANGS, ROOT, langOfPath, pageOfPath, pagePath } from './paths.mjs';

const content = loadContent();
export const AXE_SOURCE = readFileSync(join(ROOT, 'node_modules', 'axe-core', 'axe.min.js'), 'utf8');
export const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
export const KAZAKH_RE = /[ӘәҒғҚқҢңӨөҰұҮүҺһІі]/;
export const KAZAKH_TEST_STRING = 'ӘҒҚҢӨҰҮҺІ әғқңөұүһі';

const tag = (path, viewport) => `${path} @${viewport.width}px`;

// ---------------------------------------------------------------- T-10 page weight
/** Loads `url` in a fresh incognito context with the cache disabled; returns what was transferred. */
export async function measurePage(browser, url, viewport = DESKTOP) {
  const ctx = await browser.createBrowserContext();
  try {
    const page = await newPage(ctx, viewport);
    const client = await page.createCDPSession();
    await client.send('Network.enable');
    await client.send('Network.setCacheDisabled', { cacheDisabled: true });
    const started = new Map();
    const finished = [];
    client.on('Network.requestWillBeSent', (e) => { if (!started.has(e.requestId)) started.set(e.requestId, e.request.url); });
    client.on('Network.loadingFinished', (e) => finished.push({ url: started.get(e.requestId), bytes: e.encodedDataLength }));
    const origin = new URL(url).origin;
    const foreign = [];
    page.on('request', (r) => {
      const u = r.url();
      if (/^(https?|wss?|ftp):/i.test(u) && new URL(u).origin !== origin) foreign.push(u);
    });
    const messages = [];
    page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) messages.push(`${m.type()}: ${m.text()}`); });
    page.on('pageerror', (e) => messages.push(`pageerror: ${e.message}`));
    const failed = [];
    page.on('requestfailed', (r) => failed.push(`${r.url()} (${r.failure()?.errorText})`));
    const badStatus = [];
    page.on('response', (r) => { if (r.status() >= 400) badStatus.push(`${r.url()} -> ${r.status()}`); });
    const response = await open(page, url, { idle: true });
    const requests = [...started.values()].filter((u) => /^https?:/i.test(u));
    const bytes = finished.reduce((sum, f) => sum + f.bytes, 0);
    const cookies = await client.send('Network.getAllCookies').then((r) => r.cookies.map((c) => c.name)).catch(() => []);
    return { status: response.status(), bytes, requests, finished, foreign, messages, failed, badStatus, cookies };
  } finally {
    await ctx.close();
  }
}

export const WEIGHT_LIMIT = 200 * 1024;
export const REQUEST_LIMIT = 12;

// ---------------------------------------------------------------- T-12 language switching
export async function languageSwitchProblems(page, base, path, viewport = DESKTOP) {
  const problems = [];
  const lang = langOfPath(path);
  const slug = pageOfPath(path);
  const here = tag(path, viewport);
  for (const other of LANGS.filter((l) => l !== lang)) {
    await open(page, `${base}${path}`);
    const before = await page.evaluate(() => ({ title: document.title, h1: document.querySelector('h1')?.textContent.trim() }));
    const items = await languageSelectorItems(page);
    const link = items.find((i) => i.tag === 'a' && i.hreflang === other);
    if (!link || !link.visible) { problems.push(`${here}: no visible link to ${other} in the language selector`); continue; }
    await Promise.all([
      page.waitForNavigation({ waitUntil: 'load', timeout: 30000 }),
      page.click(`nav.lang a[hreflang="${other}"]`),
    ]);
    await page.evaluate(() => document.fonts.ready);
    const after = await page.evaluate(() => ({
      path: location.pathname, lang: document.documentElement.lang, title: document.title,
      h1: document.querySelector('h1')?.textContent.trim(), current: document.querySelector('nav.lang [aria-current="true"]')?.getAttribute('lang') || null,
    }));
    const wantPath = pagePath(other, slug);
    if (after.path !== wantPath) problems.push(`${here} -> ${other}: URL is ${after.path}, expected ${wantPath}`);
    if (after.lang !== other) problems.push(`${here} -> ${other}: <html lang="${after.lang}">, expected "${other}"`);
    if (after.title !== content[other].pages[slug].title) problems.push(`${here} -> ${other}: title "${after.title}", expected "${content[other].pages[slug].title}"`);
    if (after.h1 !== content[other].pages[slug].h1) problems.push(`${here} -> ${other}: h1 "${after.h1}", expected "${content[other].pages[slug].h1}"`);
    if (after.title === before.title) problems.push(`${here} -> ${other}: title did not change`);
    if (after.h1 === before.h1) problems.push(`${here} -> ${other}: h1 did not change`);
    if (after.current !== other) problems.push(`${here} -> ${other}: the selector marks "${after.current}" as current`);
  }
  return problems;
}

// ---------------------------------------------------------------- T-15 keyboard and focus
export async function skipLinkProblems(page, base, path, viewport = DESKTOP) {
  const problems = [];
  const here = tag(path, viewport);
  const lang = langOfPath(path);
  await open(page, `${base}${path}`);
  await page.keyboard.press('Tab');
  const first = await page.evaluate(() => {
    const el = document.activeElement;
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return { tag: el.tagName, cls: el.className, href: el.getAttribute('href'), text: el.textContent.trim(), box: [r.x, r.y, r.width, r.height], vw: innerWidth, vh: innerHeight, vis: cs.visibility, outline: cs.outlineStyle };
  });
  if (first.tag !== 'A' || !String(first.cls).split(/\s+/).includes('skip-link') || first.href !== '#main') {
    problems.push(`${here}: the first Tab stop is <${first.tag.toLowerCase()} class="${first.cls}" href="${first.href}">, expected a.skip-link[href="#main"]`);
    return problems;
  }
  if (first.text !== content[lang].ui.skipLink) problems.push(`${here}: skip link text "${first.text}", expected content ui.skipLink "${content[lang].ui.skipLink}"`);
  const [x, y, w, h] = first.box;
  if (!(w > 0 && h > 0 && x >= 0 && y >= 0 && x + w <= first.vw && y + h <= first.vh) || first.vis !== 'visible') {
    problems.push(`${here}: the focused skip link is not visible in the viewport (box ${[x, y, w, h].map(Math.round)})`);
  }
  await page.keyboard.press('Enter');
  const after = await page.evaluate(() => ({ id: document.activeElement?.id, tag: document.activeElement?.tagName, hash: location.hash }));
  if (after.id !== 'main') problems.push(`${here}: after Enter on the skip link the active element is <${String(after.tag).toLowerCase()} id="${after.id}">, expected main`);
  if (after.hash !== '#main') problems.push(`${here}: after Enter the URL hash is "${after.hash}"`);
  return problems;
}

const parseRgb = (s) => {
  const m = String(s).match(/rgba?\(([^)]+)\)/);
  if (!m) return null;
  const [r, g, b, a = 1] = m[1].split(/[,\s/]+/).filter(Boolean).map(Number);
  return { r, g, b, a };
};
const luminance = ({ r, g, b }) => {
  const f = (v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
export const contrast = (a, b) => { const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };

/** Tabs through the whole page and returns every stop with its computed outline. */
export async function tabStops(page, { openMenu = false, max = 80 } = {}) {
  const stops = [];
  let opened = false;
  for (let i = 0; i < max; i += 1) {
    await page.keyboard.press('Tab');
    const info = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body || el === document.documentElement) return null;
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      let bgEl = el.parentElement;
      let bg = 'rgba(0, 0, 0, 0)';
      while (bgEl) {
        const c = getComputedStyle(bgEl).backgroundColor;
        if (!/rgba\(0, 0, 0, 0\)|transparent/.test(c)) { bg = c; break; }
        bgEl = bgEl.parentElement;
      }
      if (bg === 'rgba(0, 0, 0, 0)') bg = 'rgb(255, 255, 255)';
      return {
        desc: `<${el.tagName.toLowerCase()}${el.className ? ` class="${el.className}"` : ''}${el.getAttribute('href') ? ` href="${el.getAttribute('href')}"` : ''}>`,
        outlineWidth: cs.outlineWidth, outlineStyle: cs.outlineStyle, outlineColor: cs.outlineColor, outlineOffset: cs.outlineOffset, bg,
        visible: el.checkVisibility({ visibilityProperty: true }) && r.width > 0 && r.height > 0,
        isSummary: el.tagName === 'SUMMARY',
      };
    });
    if (info === null) break;
    if (stops.length && stops[0].desc === info.desc && stops.length > 1) break;   // wrapped around
    stops.push(info);
    if (openMenu && info.isSummary && !opened) { opened = true; await page.keyboard.press('Enter'); }
  }
  return stops;
}

/** Judges the focus stops of an already loaded page. */
export async function judgeFocusRing(page, here, { openMenu = false } = {}) {
  const problems = [];
  const stops = await tabStops(page, { openMenu });
  if (stops.length < 3) problems.push(`${here}: only ${stops.length} focus stops found`);
  for (const s of stops) {
    const width = parseFloat(s.outlineWidth);
    if (s.outlineStyle === 'none' || !(width >= 2)) problems.push(`${here}: ${s.desc} shows outline ${s.outlineStyle} ${s.outlineWidth} when focused (need >= 2px, not none)`);
    if (!s.visible) problems.push(`${here}: ${s.desc} receives focus but is not visible`);
    const oc = parseRgb(s.outlineColor);
    const bg = parseRgb(s.bg);
    if (oc && bg && contrast(oc, bg) < 3) problems.push(`${here}: ${s.desc} focus ring ${s.outlineColor} on ${s.bg} has contrast ${contrast(oc, bg).toFixed(2)}:1 (< 3:1)`);
  }
  if (openMenu && !stops.some((s) => /href="\/(kk|ru|en)\/education\/"/.test(s.desc))) problems.push(`${here}: the opened menu added no focus stops`);
  return problems;
}

export async function focusRingProblems(page, base, path, viewport = DESKTOP, { openMenu = false } = {}) {
  await open(page, `${base}${path}`);
  return judgeFocusRing(page, tag(path, viewport) + (openMenu ? ' (menu open)' : ''), { openMenu });
}

/** Runs axe-core on the page that is currently loaded; returns the raw violations. */
export async function runAxe(page) {
  await page.evaluate(AXE_SOURCE);
  const out = await page.evaluate(async (tags) => {
    const result = await window.axe.run(document, { runOnly: { type: 'tag', values: tags }, resultTypes: ['violations'] });
    return {
      passes: result.passes ? result.passes.length : -1,
      violations: result.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.map((n) => n.target.join(' ')) })),
    };
  }, AXE_TAGS);
  return out;
}

/** axe-core on one page; returns violations as `page @width: axe rule (impact) help: selector | selector`. */
export async function axeProblems(page, base, path, viewport = DESKTOP, { openMenu = false } = {}) {
  await open(page, `${base}${path}`);
  if (openMenu && (await page.$('details.menu summary'))) {
    const visible = await page.evaluate(() => document.querySelector('details.menu summary').getBoundingClientRect().width > 0);
    if (visible) await page.click('details.menu summary');
  }
  const { violations, passes } = await runAxe(page);
  if (passes < 10) return [`${tag(path, viewport)}: axe evaluated only ${passes} passing rules, so it did not really run on this page`];
  return violations.map((v) => `${tag(path, viewport)}${openMenu ? ' (menu open)' : ''}: axe ${v.id} (${v.impact}) ${v.help}: ${v.nodes.slice(0, 6).join(' | ')}`);
}

// ---------------------------------------------------------------- T-21 glyphs
export const SITE_FONT = /^(Onest|Source Serif 4)(\s|$)/;

/** Picks the h1, a paragraph and a list item whose text holds a Kazakh letter, and asks Chrome for the platform fonts. */
export async function glyphProblems(page, base, path) {
  const problems = [];
  await open(page, `${base}${path}`);
  const client = await page.createCDPSession();
  try {
    await client.send('DOM.enable');
    await client.send('CSS.enable');
    await client.send('DOM.getDocument', { depth: -1 });
    const kazakh = KAZAKH_RE.source;
    const targets = [
      ['h1', 'main h1'],
      ['paragraph', 'main p'],
      ['list item', 'main li, nav li, footer li'],
    ];
    const platformFonts = async (selector) => {
      const { root } = await client.send('DOM.getDocument', { depth: 0 });
      const { nodeIds } = await client.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector });
      const fonts = [];
      for (const nodeId of nodeIds) fonts.push(...(await client.send('CSS.getPlatformFontsForNode', { nodeId })).fonts);
      return { nodes: nodeIds.length, fonts };
    };
    const judge = (label, what, fonts) => {
      if (fonts.length === 0) problems.push(`${path}: Chrome reported no platform font for ${what} in the ${label}`);
      for (const f of fonts) {
        if (!f.isCustomFont || !SITE_FONT.test(f.familyName)) problems.push(`${path}: ${what} in the ${label} is drawn with "${f.familyName}" (${f.postScriptName}, custom=${f.isCustomFont}), not with a site font`);
      }
    };
    for (const [label, selector] of targets) {
      // the first VISIBLE element of the kind that contains a Kazakh letter, plus the elements below it that hold the text
      // themselves (Chrome reports fonts per inline formatting context, so an <li> around a link can report nothing);
      // they are marked with an attribute so that the DOM domain of a second CDP session can find them
      const marked = await page.evaluate((sel, re) => {
        const rx = new RegExp(re);
        for (const old of document.querySelectorAll('[data-t21]')) old.removeAttribute('data-t21');
        // prefer an element with a Kazakh-specific letter; when the page has none of that kind (for example a one-word h1 such as
        // "Байланыс"), take the first visible one and judge its whole text instead
        const visible = [...document.querySelectorAll(sel)].filter((e) => e.checkVisibility() && e.textContent.trim() !== '');
        const el = visible.find((e) => rx.test(e.textContent)) || visible[0];
        if (!el) return 0;
        const holders = [el, ...[...el.querySelectorAll('*')].filter((d) => [...d.childNodes].some((n) => n.nodeType === 3 && rx.test(n.textContent)))];
        holders.forEach((h) => h.setAttribute('data-t21', ''));
        return holders.length;
      }, selector, kazakh);
      if (marked === 0) { problems.push(`${path}: no visible ${label} (selector "${selector}")`); continue; }
      judge(label, 'the text', (await platformFonts('[data-t21]')).fonts);

      // the 18 Kazakh letters alone, in a span inside the same element
      await page.evaluate(async (text) => {
        const el = document.querySelector('[data-t21]');
        const s = document.createElement('div');   // a block: Chrome reports platform fonts for block containers
        s.setAttribute('data-glyph-probe', '');
        s.textContent = ` ${text}`;
        el.appendChild(s);
        void s.offsetHeight;                     // layout now, so that the font subsets for these letters start loading
        await document.fonts.ready;              // ... and wait until they are loaded
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      }, KAZAKH_TEST_STRING);
      judge(label, 'the 18 Kazakh letters', (await platformFonts('[data-glyph-probe]')).fonts);
      await page.evaluate(() => { document.querySelector('[data-glyph-probe]')?.remove(); });
    }
  } finally {
    await client.detach().catch(() => {});
  }
  return problems;
}

/** Control for T-21: the platform fonts of the h1 when it is forced into a system font (the check must be able to see that). */
export async function glyphControlFonts(page, base, path = '/kk/') {
  await open(page, `${base}${path}`);
  const client = await page.createCDPSession();
  try {
    await client.send('DOM.enable');
    await client.send('CSS.enable');
    await page.evaluate(async () => {
      const h1 = document.querySelector('main h1');
      h1.setAttribute('data-t21-control', '');
      h1.style.fontFamily = 'Menlo, Courier, monospace';      // CSSOM, allowed under the CSP
      void h1.offsetHeight;
      await document.fonts.ready;
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    });
    const { root } = await client.send('DOM.getDocument', { depth: 0 });
    const { nodeId } = await client.send('DOM.querySelector', { nodeId: root.nodeId, selector: '[data-t21-control]' });
    return (await client.send('CSS.getPlatformFontsForNode', { nodeId })).fonts;
  } finally {
    await client.detach().catch(() => {});
  }
}

/** The three kk pages with most Kazakh-specific letters (counted in the content file) plus /kk/. */
export function mostKazakhPages() {
  const counts = Object.keys(content.kk.pages).map((slug) => {
    const text = JSON.stringify(content.kk.pages[slug]) + (slug === 'contact' ? JSON.stringify(content.kk.contact) : '');
    const n = [...text].filter((c) => KAZAKH_RE.test(c)).length;
    return { slug, n };
  }).sort((a, b) => b.n - a.n);
  const top = counts.slice(0, 3).map((c) => pagePath('kk', c.slug));
  return { top, counts, paths: [...new Set([...top, '/kk/'])] };
}

// ---------------------------------------------------------------- T-17 unknown URLs
/** Requests a URL that does not exist; the answer must be status 404 with the styled three-language page. */
export async function notFoundProblems(browser, base, missing) {
  const problems = [];
  const p = await newPage(browser, DESKTOP);
  try {
    const failedAssets = [];
    p.on('response', (r) => { if (r.status() >= 400 && r.request().resourceType() !== 'document') failedAssets.push(`${r.url()} -> ${r.status()}`); });
    const response = await open(p, `${base}${missing}`);
    if (response.status() !== 404) problems.push(`${missing}: status ${response.status()}, expected 404`);
    const m = await p.evaluate(() => ({
      bg: getComputedStyle(document.body).backgroundColor,
      font: getComputedStyle(document.querySelector('h1')).fontFamily,
      h1: [...document.querySelectorAll('h1 span[lang]')].map((s) => s.getAttribute('lang')),
      links: [...document.querySelectorAll('main a')].map((a) => a.getAttribute('href')),
      rules: [...document.styleSheets].reduce((n, s) => n + s.cssRules.length, 0),
    }));
    if (m.bg !== 'rgb(11, 37, 48)') problems.push(`${missing}: the page is not styled (body background ${m.bg}, expected the night colour #0B2530 of the 404 page)`);   // design v1.1: the 404 page is dark; an unstyled page would be transparent/white
    if (!/Source Serif 4/.test(m.font)) problems.push(`${missing}: h1 font-family is ${m.font}`);
    if (m.rules < 10) problems.push(`${missing}: stylesheet not loaded (${m.rules} rules)`);
    if (JSON.stringify(m.h1) !== JSON.stringify(LANGS)) problems.push(`${missing}: h1 languages ${JSON.stringify(m.h1)}`);
    if (JSON.stringify(m.links) !== JSON.stringify(['/kk/', '/ru/', '/en/'])) problems.push(`${missing}: links ${JSON.stringify(m.links)}`);
    for (const f of failedAssets) problems.push(`${missing}: ${f}`);
  } finally {
    await p.close();
  }
  return problems;
}

// ---------------------------------------------------------------- shared page-level checks (T-04 / T-09 in the browser)
/** What a browser sees in <head> and <html>; used for the deployed repeat of T-04. */
export async function metadataProblems(page, base, path, { requireAbsolute = false } = {}) {
  const problems = [];
  const response = await open(page, `${base}${path}`);
  if (response.status() !== 200) problems.push(`${path}: status ${response.status()}`);
  const lang = langOfPath(path);
  const slug = pageOfPath(path);
  const m = await page.evaluate(() => ({
    lang: document.documentElement.lang,
    charset: document.characterSet,
    title: document.title,
    description: document.querySelector('meta[name="description"]')?.content || '',
    canonical: document.querySelector('link[rel="canonical"]')?.href || null,
    canonicalAttr: document.querySelector('link[rel="canonical"]')?.getAttribute('href') || null,
    alternates: Object.fromEntries([...document.querySelectorAll('link[rel="alternate"][hreflang]')].map((l) => [l.getAttribute('hreflang'), l.href])),
    contentType: document.contentType,
  }));
  if (m.lang !== lang) problems.push(`${path}: <html lang="${m.lang}">, expected "${lang}"`);
  if (m.charset.toLowerCase() !== 'utf-8') problems.push(`${path}: document encoding is ${m.charset}`);
  if (m.title.trim() === '') problems.push(`${path}: empty title`);
  if (m.description.trim() === '') problems.push(`${path}: empty description`);
  if (slug !== null) {
    if (m.title !== content[lang].pages[slug].title) problems.push(`${path}: title "${m.title}" differs from content`);
    if (m.description !== content[lang].pages[slug].description) problems.push(`${path}: description differs from content`);
  }
  if (path !== '/404.html') {
    const origin = new URL(base).origin;
    if (m.canonical !== `${origin}${path}`) problems.push(`${path}: canonical is ${m.canonical}, expected ${origin}${path}`);
    if (requireAbsolute && !/^https:\/\//.test(m.canonicalAttr || '')) problems.push(`${path}: canonical href is "${m.canonicalAttr}", not an absolute https URL (build with SITE_URL=<public origin>)`);
    const want = slug === null
      ? { kk: '/kk/', ru: '/ru/', en: '/en/', 'x-default': '/' }
      : { kk: pagePath('kk', slug), ru: pagePath('ru', slug), en: pagePath('en', slug), 'x-default': '/' };
    for (const [code, p] of Object.entries(want)) if (m.alternates[code] !== `${origin}${p}`) problems.push(`${path}: hreflang ${code} is ${m.alternates[code]}, expected ${origin}${p}`);
  }
  return problems;
}

/** Internal links and assets of the loaded page, fetched from inside the page; every one must answer 200. */
export async function linkProblems(page, base, path) {
  const problems = [];
  await open(page, `${base}${path}`);
  const refs = await page.evaluate(() => {
    const out = new Set();
    for (const el of document.querySelectorAll('[href], [src]')) {
      const raw = el.getAttribute('href') ?? el.getAttribute('src');
      if (!raw || raw.startsWith('#') || /^(mailto|tel):/i.test(raw)) continue;
      const u = new URL(raw, location.href);
      if (u.origin === location.origin) { u.hash = ''; out.add(u.href); }
    }
    return [...out];
  });
  for (const url of refs) {
    const status = await page.evaluate(async (u) => (await fetch(u, { method: 'GET', cache: 'no-store' })).status, url);
    if (status !== 200) problems.push(`${path}: ${url} answered ${status}`);
  }
  const counts = await page.evaluate(() => ({
    h1: document.querySelectorAll('h1').length,
    main: document.querySelectorAll('main#main').length,
    skip: document.querySelector('a.skip-link[href="#main"]') ? 1 : 0,
  }));
  if (counts.h1 !== 1) problems.push(`${path}: ${counts.h1} h1 elements`);
  if (counts.main !== 1) problems.push(`${path}: ${counts.main} main#main elements`);
  if (counts.skip !== 1) problems.push(`${path}: no skip link`);
  return problems;
}

export { DESKTOP, MOBILE, visibleLinks, visibleMainNav };
