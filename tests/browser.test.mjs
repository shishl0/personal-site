// Real Chrome (puppeteer-core) against a static server over dist/: T-10 ... T-14, T-16 (browser part), T-17 (404 page
// served with status 404), T-18, T-19, T-21. The server sends the security headers of dist/.htaccess, so every page is
// also exercised under the real Content-Security-Policy.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { expectNone } from './helpers/assert.mjs';
import {
  DESKTOP, MOBILE, isVisible, languageSelectorItems, launchBrowser, newPage, open, visibleMainNav,
} from './helpers/browser.mjs';
import {
  REQUEST_LIMIT, SITE_FONT, WEIGHT_LIMIT, glyphControlFonts, glyphProblems, languageSwitchProblems, measurePage, mostKazakhPages, notFoundProblems,
} from './helpers/browser-checks.mjs';
import { loadContent } from './helpers/content.mjs';
import { startStaticServer } from './helpers/server.mjs';
import { LANGS, PAGES, contentPages, expectedHtmlPaths, pagePath } from './helpers/paths.mjs';

const ALL_PATHS = expectedHtmlPaths();
const CONTENT_PAGES = contentPages();
const content = loadContent();

let server;
let browser;
let page;

beforeAll(async () => {
  server = await startStaticServer();
  browser = await launchBrowser();
  page = await newPage(browser, DESKTOP);
});

afterAll(async () => {
  await browser?.close();
  await server?.close();
});

const kb = (n) => `${(n / 1024).toFixed(1)} KB`;

// ================================================================ T-10
describe('T-10 page weight and requests', () => {
  it('T-10 each page loaded cold in Chrome transfers at most 200 KB in at most 12 requests, all to its own origin [AC-26,AC-28]', async () => {
    const problems = [];
    const summary = [];
    for (const path of ALL_PATHS) {
      const m = await measurePage(browser, `${server.url}${path}`);
      summary.push(`${path}: ${kb(m.bytes)} in ${m.requests.length} requests`);
      if (m.status !== 200) problems.push(`${path}: status ${m.status}`);
      if (m.bytes > WEIGHT_LIMIT) problems.push(`${path}: ${kb(m.bytes)} transferred, limit ${kb(WEIGHT_LIMIT)}`);
      if (m.requests.length > REQUEST_LIMIT) problems.push(`${path}: ${m.requests.length} requests, limit ${REQUEST_LIMIT}`);
      if (m.requests.length < 3) problems.push(`${path}: only ${m.requests.length} requests were seen (measurement problem)`);
      if (m.foreign.length) problems.push(`${path}: requests to another origin: ${m.foreign.join(', ')}`);
    }
    console.log(`T-10 measurements (cold cache):\n  ${summary.join('\n  ')}`);
    expectNone(problems);
  });

  it('T-10 no page produces a console error, a CSP violation, a failed request or an HTTP error status [AC-26,AC-28]', async () => {
    const problems = [];
    for (const path of ALL_PATHS) {
      const m = await measurePage(browser, `${server.url}${path}`);
      for (const msg of m.messages) problems.push(`${path}: console ${msg}`);
      for (const f of m.failed) problems.push(`${path}: request failed ${f}`);
      for (const s of m.badStatus) problems.push(`${path}: ${s}`);
    }
    expectNone(problems);
  });
});

// ================================================================ T-11
describe('T-11 navigation', () => {
  const expectedLabels = (lang) => PAGES.map((s) => content[lang].nav[s]);
  const expectedHrefs = (lang) => PAGES.map((s) => pagePath(lang, s));

  /** Opens the menu when only the closed disclosure is available; returns the visible nav and how many clicks that took. */
  async function reachNav(p) {
    let nav = await visibleMainNav(p);
    let clicks = 0;
    if (nav.links.length === 0 && (await isVisible(p, 'details.menu summary'))) {
      await p.click('details.menu summary');
      clicks += 1;
      nav = await visibleMainNav(p);
    }
    return { nav, clicks };
  }

  it('T-11 from home every other page opens in at most 2 clicks, with the same order and labels everywhere and aria-current on the current link [AC-06]', async () => {
    const problems = [];
    for (const viewport of [DESKTOP, MOBILE]) {
      const p = await newPage(browser, viewport);
      try {
        for (const lang of LANGS) {
          for (const slug of PAGES.filter((s) => s !== 'home')) {
            const where = `/${lang}/ -> ${slug} @${viewport.width}px`;
            await open(p, `${server.url}${pagePath(lang, 'home')}`);
            const { nav, clicks } = await reachNav(p);
            if (nav.links.length !== 7) { problems.push(`${where}: ${nav.links.length} visible navigation links, expected 7`); continue; }
            if (JSON.stringify(nav.links.map((l) => l.href)) !== JSON.stringify(expectedHrefs(lang))) problems.push(`${where}: home navigation order is ${nav.links.map((l) => l.href).join(' ')}`);
            if (JSON.stringify(nav.links.map((l) => l.text)) !== JSON.stringify(expectedLabels(lang))) problems.push(`${where}: home navigation labels are ${nav.links.map((l) => l.text).join(' | ')}`);
            const link = nav.links.find((l) => l.href === pagePath(lang, slug));
            if (!link) { problems.push(`${where}: no link to ${pagePath(lang, slug)}`); continue; }
            await Promise.all([
              p.waitForNavigation({ waitUntil: 'load' }),
              p.mouse.click(link.box.x + link.box.width / 2, link.box.y + link.box.height / 2),
            ]);
            await p.evaluate(() => document.fonts.ready);
            const total = clicks + 1;
            if (total > 2) problems.push(`${where}: needed ${total} clicks`);
            const here = new URL(p.url()).pathname;
            if (here !== pagePath(lang, slug)) { problems.push(`${where}: arrived at ${here}`); continue; }
            const h1 = await p.evaluate(() => document.querySelector('h1')?.textContent.trim());
            if (h1 !== content[lang].pages[slug].h1) problems.push(`${where}: h1 is "${h1}"`);
            const second = (await reachNav(p)).nav;
            if (JSON.stringify(second.links.map((l) => [l.href, l.text])) !== JSON.stringify(nav.links.map((l) => [l.href, l.text]))) {
              problems.push(`${where}: the navigation on ${here} differs from the one on the home page`);
            }
            const current = second.links.filter((l) => l.ariaCurrent === 'page').map((l) => l.href);
            if (JSON.stringify(current) !== JSON.stringify([pagePath(lang, slug)])) problems.push(`${where}: aria-current="page" is on ${JSON.stringify(current)} instead of ${pagePath(lang, slug)}`);
          }
        }
      } finally {
        await p.close();
      }
    }
    expectNone(problems);
  });
});

describe('T-11 line length', () => {
  it('T-11 no line of text is longer than 75 characters (75ch of its own font) on any page at 1280 and 1920 px [NFR-03]', async () => {
    const p = await newPage(browser, DESKTOP);
    const problems = [];
    try {
      for (const width of [1280, 1920]) {
        await p.setViewport({ width, height: 900, deviceScaleFactor: 1 });
        for (const path of ALL_PATHS) {
          await open(p, `${server.url}${path}`);
          const offenders = await p.evaluate(() => {
            const out = [];
            const limitOf = (el) => {
              const probe = document.createElement('span');
              probe.style.display = 'inline-block';       // CSSOM, allowed under the CSP
              probe.style.width = '75ch';
              probe.style.height = '1px';
              el.appendChild(probe);
              const w = probe.getBoundingClientRect().width;
              probe.remove();
              return w;
            };
            for (const el of document.querySelectorAll('main p, main dd, main dt, main li, main h1, main h2')) {
              if (!el.checkVisibility() || el.textContent.trim() === '') continue;
              const range = document.createRange();
              range.selectNodeContents(el);
              const widest = Math.max(0, ...[...range.getClientRects()].map((r) => r.width));
              const limit = limitOf(el);
              if (widest > limit + 1) out.push(`${el.tagName.toLowerCase()} "${el.textContent.trim().slice(0, 30)}" line ${Math.round(widest)}px > 75ch = ${Math.round(limit)}px`);
            }
            return out.slice(0, 5);
          });
          for (const o of offenders) problems.push(`${path} @${width}px: ${o}`);
        }
      }
    } finally { await p.close(); }
    expectNone(problems);
  });
});

// ================================================================ T-12
describe('T-12 language switching in the browser', () => {
  it('T-12 on all 21 content pages at 1280 px the selector leads to the same page in the other language: URL, lang, title and h1 change [AC-03,AC-05]', async () => {
    const p = await newPage(browser, DESKTOP);
    const problems = [];
    try {
      for (const { path } of CONTENT_PAGES) problems.push(...(await languageSwitchProblems(p, server.url, path, DESKTOP)));
    } finally { await p.close(); }
    expectNone(problems);
  });

  it('T-12 the same on all 21 content pages at 390 px [AC-03,AC-05]', async () => {
    const p = await newPage(browser, MOBILE);
    const problems = [];
    try {
      for (const { path } of CONTENT_PAGES) problems.push(...(await languageSwitchProblems(p, server.url, path, MOBILE)));
    } finally { await p.close(); }
    expectNone(problems);
  });
});

// ================================================================ T-13
describe('T-13 responsive layout', () => {
  const WIDTHS = [320, 390, 768, 1280, 1920];

  it('T-13 no horizontal scroll and nothing beyond the right edge at 320, 390, 768, 1280 and 1920 px on every page [AC-09,AC-10]', async () => {
    const p = await newPage(browser, { width: 1280, height: 800 });
    const problems = [];
    try {
      for (const width of WIDTHS) {
        await p.setViewport({ width, height: 800, deviceScaleFactor: 1 });
        for (const path of ALL_PATHS) {
          await open(p, `${server.url}${path}`);
          const m = await p.evaluate(() => {
            const iw = window.innerWidth;
            const offenders = [];
            for (const el of document.body.querySelectorAll('*')) {
              if (el.closest('svg') && el.tagName.toLowerCase() !== 'svg') continue;
              if (el.classList.contains('skip-link') || !el.checkVisibility()) continue;
              const r = el.getBoundingClientRect();
              if (r.width === 0 && r.height === 0) continue;
              if (r.right > iw + 1 || r.left < -1) offenders.push(`${el.tagName.toLowerCase()}${el.className ? `.${String(el.className).split(' ')[0]}` : ''} [${Math.round(r.left)}..${Math.round(r.right)}]`);
            }
            return { scrollWidth: document.documentElement.scrollWidth, bodyScrollWidth: document.body.scrollWidth, innerWidth: iw, offenders: offenders.slice(0, 5) };
          });
          if (m.scrollWidth > m.innerWidth) problems.push(`${path} @${width}px: scrollWidth ${m.scrollWidth} > innerWidth ${m.innerWidth}`);
          if (m.bodyScrollWidth > m.innerWidth) problems.push(`${path} @${width}px: body scrollWidth ${m.bodyScrollWidth} > innerWidth ${m.innerWidth}`);
          if (m.offenders.length) problems.push(`${path} @${width}px: elements beyond the viewport: ${m.offenders.join(', ')}`);
        }
      }
    } finally { await p.close(); }
    expectNone(problems);
  });

  it('T-13 with the text enlarged to 150 % and 200 % at 390 and 320 px: no horizontal scroll and the menu button does not cover the site name [NFR-01,NFR-02]', async () => {
    const problems = [];
    for (const width of [390, 320]) {
      const p = await newPage(browser, { ...MOBILE, width });
      await p.setBypassCSP(true);   // only to inject the enlarged font size; the real pages keep their CSP
      try {
        for (const pct of [150, 200]) {
          for (const { path } of CONTENT_PAGES) {
            await open(p, `${server.url}${path}`);
            await p.addStyleTag({ content: `html{font-size:${pct}% !important}` });
            const m = await p.evaluate(() => {
              const name = document.querySelector('.site-name').getBoundingClientRect();
              const menu = document.querySelector('details.menu summary').getBoundingClientRect();
              const overlap = !(menu.right <= name.left || menu.left >= name.right || menu.bottom <= name.top || menu.top >= name.bottom);
              return { scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth, overlap };
            });
            if (m.scrollWidth > m.innerWidth) problems.push(`${path} @${width}px, text ${pct}%: scrollWidth ${m.scrollWidth} > ${m.innerWidth}`);
            if (m.overlap) problems.push(`${path} @${width}px, text ${pct}%: the menu button covers the site name`);
          }
        }
      } finally { await p.close(); }
    }
    expectNone(problems);
  });
  it('T-13 at 390 px the menu button, every visible navigation link and the language selector are at least 44 x 44 px [AC-10]', async () => {
    const p = await newPage(browser, MOBILE);
    const problems = [];
    const small = (b) => b.width < 44 - 0.01 || b.height < 44 - 0.01;
    const fmt = (b) => `${b.width.toFixed(1)}x${b.height.toFixed(1)}`;
    try {
      for (const { path } of CONTENT_PAGES) {
        await open(p, `${server.url}${path}`);
        const summaryBox = await p.evaluate(() => {
          const s = document.querySelector('details.menu summary');
          const r = s.getBoundingClientRect();
          return { visible: s.checkVisibility() && r.width > 0, width: r.width, height: r.height };
        });
        if (!summaryBox.visible) problems.push(`${path}: the menu button is not visible at 390 px`);
        else if (small(summaryBox)) problems.push(`${path}: menu button is ${fmt(summaryBox)}, needs >= 44x44`);
        const items = await languageSelectorItems(p);
        if (items.length !== 3) problems.push(`${path}: ${items.length} language selector items`);
        for (const it of items) {
          if (!it.visible) problems.push(`${path}: language item "${it.text}" is not visible`);
          else if (small(it.box)) problems.push(`${path}: language item "${it.text}" is ${fmt(it.box)}, needs >= 44x44`);
        }
        await p.click('details.menu summary');
        const nav = await visibleMainNav(p);
        if (nav.which !== 'menu') problems.push(`${path}: the visible navigation is "${nav.which}", expected the menu`);
        if (nav.links.length !== 7) problems.push(`${path}: ${nav.links.length} visible navigation links, expected 7`);
        for (const l of nav.links) if (small(l.box)) problems.push(`${path}: nav link "${l.text}" is ${fmt(l.box)}, needs >= 44x44`);
      }
    } finally { await p.close(); }
    expectNone(problems);
  });
});

// ================================================================ T-14
describe('T-14 mobile menu', () => {
  it('T-14 at 390 px the details menu opens with 7 links, closes, and works with Enter and Space on the summary [AC-10]', async () => {
    const p = await newPage(browser, MOBILE);
    const problems = [];
    const state = () => p.evaluate(() => document.querySelector('details.menu').open);
    try {
      for (const { path, lang } of CONTENT_PAGES) {
        await open(p, `${server.url}${path}`);
        if (await state()) problems.push(`${path}: the menu is open on load`);
        if ((await visibleMainNav(p)).links.length !== 0) problems.push(`${path}: navigation links are visible while the menu is closed`);

        await p.click('details.menu summary');
        if (!(await state())) problems.push(`${path}: click on the menu button did not open it`);
        const nav = await visibleMainNav(p);
        if (nav.links.length !== 7) problems.push(`${path}: ${nav.links.length} links visible in the open menu, expected 7`);
        if (JSON.stringify(nav.links.map((l) => l.href)) !== JSON.stringify(PAGES.map((s) => pagePath(lang, s)))) problems.push(`${path}: the open menu lists ${nav.links.map((l) => l.href).join(' ')}`);
        await p.click('details.menu summary');
        if (await state()) problems.push(`${path}: a second click did not close the menu`);
        if ((await visibleMainNav(p)).links.length !== 0) problems.push(`${path}: links are still visible after the menu was closed`);

        // keyboard: focus the summary, Enter opens and closes, Space opens and closes
        await p.focus('details.menu summary');
        for (const [key, label] of [['Enter', 'Enter'], ['Enter', 'Enter'], ['Space', 'Space'], ['Space', 'Space']]) {
          const before = await state();
          await p.keyboard.press(key);
          const afterState = await state();
          if (afterState === before) problems.push(`${path}: ${label} on the summary did not toggle the menu (was ${before ? 'open' : 'closed'})`);
        }
        // opened by keyboard, the next Tab goes to the first link of the menu
        await p.keyboard.press('Enter');
        await p.keyboard.press('Tab');
        const focused = await p.evaluate(() => document.activeElement.getAttribute('href'));
        if (focused !== pagePath(lang, 'home')) problems.push(`${path}: after opening with Enter, Tab moved focus to ${focused}, expected ${pagePath(lang, 'home')}`);
      }
    } finally { await p.close(); }
    expectNone(problems);
  });

  it('T-14 with JavaScript switched off the menu still opens and shows all 7 links [AC-10,AC-10b]', async () => {
    const p = await newPage(browser, MOBILE);
    await p.setJavaScriptEnabled(false);
    const problems = [];
    try {
      for (const { path, lang } of CONTENT_PAGES) {
        await open(p, `${server.url}${path}`);
        await p.click('details.menu summary');
        const nav = await visibleMainNav(p);
        if (nav.links.length !== 7) problems.push(`${path} (JavaScript off): ${nav.links.length} visible links, expected 7`);
        else if (JSON.stringify(nav.links.map((l) => l.href)) !== JSON.stringify(PAGES.map((s) => pagePath(lang, s)))) problems.push(`${path} (JavaScript off): wrong links ${nav.links.map((l) => l.href).join(' ')}`);
      }
    } finally { await p.close(); }
    expectNone(problems);
  });
});

// ================================================================ T-16 (browser part)
describe('T-16 contact page in the browser', () => {
  it('T-16 the contact page shows one GitHub profile link, the privacy text in its language, no mailto, no form control; every external link on every page is a GitHub link [AC-14,AC-15,AC-22]', async () => {
    const problems = [];
    for (const viewport of [DESKTOP, MOBILE]) {
      const p = await newPage(browser, viewport);
      try {
        for (const lang of LANGS) {
          const path = pagePath(lang, 'contact');
          await open(p, `${server.url}${path}`);
          const m = await p.evaluate(() => {
            const vis = (el) => el.checkVisibility() && el.getBoundingClientRect().width > 0;
            const links = [...document.querySelectorAll('ul.contact-links a')].map((a) => ({ href: a.href, rel: a.getAttribute('rel'), visible: vis(a) }));
            return {
              profile: [...document.querySelectorAll('a')].filter((a) => a.getAttribute('href') === 'https://github.com/shishl0').map((a) => ({ rel: a.getAttribute('rel'), visible: vis(a) })),
              links,
              mailto: document.querySelectorAll('a[href^="mailto:" i], a[href^="tel:" i]').length,
              controls: document.querySelectorAll('form, input, textarea, select, button').length,
              privacyText: document.querySelector('#privacy')?.innerText || '',
              privacyVisible: document.querySelector('#privacy') ? vis(document.querySelector('#privacy')) : false,
              cookieText: document.body.innerText,
            };
          });
          const where = `${path} @${viewport.width}px`;
          if (m.profile.length !== 1) problems.push(`${where}: ${m.profile.length} GitHub profile links, expected 1`);
          else {
            if (m.profile[0].rel !== 'noopener noreferrer') problems.push(`${where}: profile link rel="${m.profile[0].rel}"`);
            if (!m.profile[0].visible) problems.push(`${where}: profile link is not visible`);
          }
          for (const l of m.links) if (l.rel !== 'noopener noreferrer' || !l.visible || !l.href.startsWith('https://github.com/')) problems.push(`${where}: contact link ${l.href} rel="${l.rel}" visible=${l.visible}`);
          if (m.mailto) problems.push(`${where}: ${m.mailto} mailto:/tel: links`);
          if (m.controls) problems.push(`${where}: ${m.controls} form controls`);
          if (!m.privacyVisible) problems.push(`${where}: the privacy section is not visible`);
          for (const para of content[lang].contact.privacy) if (!m.privacyText.replace(/\s+/g, ' ').includes(para.replace(/\s+/g, ' '))) problems.push(`${where}: privacy paragraph missing: "${para.slice(0, 50)}..."`);
          if (/[@]/.test(m.cookieText)) problems.push(`${where}: an at sign is visible on the page`);
        }
        // every external link on every page leads to github.com with rel noopener noreferrer
        for (const path of ALL_PATHS) {
          await open(p, `${server.url}${path}`);
          const external = await p.evaluate(() => [...document.querySelectorAll('a[href]')]
            .filter((a) => a.origin !== location.origin)
            .map((a) => ({ href: a.href, host: a.hostname, rel: a.getAttribute('rel') })));
          for (const e of external) {
            if (e.host !== 'github.com') problems.push(`${path} @${viewport.width}px: external link to ${e.host}: ${e.href}`);
            if (e.rel !== 'noopener noreferrer') problems.push(`${path} @${viewport.width}px: ${e.href} has rel="${e.rel}"`);
          }
        }
      } finally { await p.close(); }
    }
    expectNone(problems);
  });
});

// ================================================================ T-17 (local)
describe('T-17 unknown URLs end on the styled 404 page (local server)', () => {
  it('T-17 /zzz and /ru/education/zzz answer status 404 with the styled page and links to /kk/ /ru/ /en/ [AC-16]', async () => {
    const problems = [];
    for (const missing of ['/zzz', '/ru/education/zzz', '/kk/zzz/', '/en/assets/missing.png']) problems.push(...(await notFoundProblems(browser, server.url, missing)));
    expectNone(problems);
  });
});

// ================================================================ T-18
describe('T-18 reduced motion', () => {
  it('T-18 with prefers-reduced-motion: reduce the route animation is off (animation-name none or duration 0s); with no preference it runs [AC-20,NFR-02]', async () => {
    const problems = [];
    const readAnimation = (p) => p.evaluate(() => {
      const line = document.querySelector('.route-line');
      const dots = [...document.querySelectorAll('.route-dot')];
      const info = (el) => { const cs = getComputedStyle(el); return { name: cs.animationName, duration: cs.animationDuration }; };
      return { line: line && info(line), dots: dots.map(info), count: dots.length };
    });
    for (const lang of LANGS) {
      const path = pagePath(lang, 'home');
      const p = await newPage(browser, DESKTOP);
      try {
        await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
        await open(p, `${server.url}${path}`);
        const reduced = await readAnimation(p);
        if (!reduced.line) { problems.push(`${path}: .route-line not found`); continue; }
        const off = (a) => a.name === 'none' || /^0(\.0+)?m?s$/.test(a.duration);
        if (!off(reduced.line)) problems.push(`${path}: with reduced motion .route-line has animation-name "${reduced.line.name}", duration "${reduced.line.duration}"`);
        if (reduced.count !== 4) problems.push(`${path}: ${reduced.count} .route-dot elements, expected 4`);
        reduced.dots.forEach((d, i) => { if (!off(d)) problems.push(`${path}: with reduced motion .route-dot ${i + 1} animates (${d.name} ${d.duration})`); });

        // control: without the preference the same selectors do animate, so the check above can fail
        await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]);
        await open(p, `${server.url}${path}`);
        const normal = await readAnimation(p);
        if (off(normal.line)) problems.push(`${path}: control failed, .route-line does not animate without the reduced-motion setting (${normal.line.name} ${normal.line.duration})`);
      } finally { await p.close(); }
    }
    expectNone(problems);
  });
});

// ================================================================ T-19
describe('T-19 no cookie and no storage', () => {
  it('T-19 after visiting all pages there is no cookie, no localStorage and no sessionStorage entry [AC-02,AC-28]', async () => {
    const ctx = await browser.createBrowserContext();
    const problems = [];
    try {
      const p = await newPage(ctx, DESKTOP);
      const setCookie = [];
      p.on('response', (r) => { if (r.headers()['set-cookie']) setCookie.push(r.url()); });
      for (const path of [...ALL_PATHS, '/zzz']) {
        await open(p, `${server.url}${path}`);
        const s = await p.evaluate(async () => ({
          cookie: document.cookie,
          local: localStorage.length,
          session: sessionStorage.length,
          databases: indexedDB.databases ? (await indexedDB.databases()).length : 0,
          caches: window.caches ? (await caches.keys()).length : 0,
          workers: navigator.serviceWorker ? (await navigator.serviceWorker.getRegistrations()).length : 0,
        }));
        if (s.cookie !== '') problems.push(`${path}: document.cookie is not empty (${s.cookie.split(';').length} cookie(s))`);
        if (s.local !== 0) problems.push(`${path}: localStorage has ${s.local} entries`);
        if (s.session !== 0) problems.push(`${path}: sessionStorage has ${s.session} entries`);
        if (s.databases !== 0) problems.push(`${path}: ${s.databases} IndexedDB databases`);
        if (s.caches !== 0) problems.push(`${path}: ${s.caches} Cache Storage entries`);
        if (s.workers !== 0) problems.push(`${path}: ${s.workers} service workers`);
      }
      for (const url of setCookie) problems.push(`${url}: the response sets a cookie`);
      const jar = await ctx.cookies();
      if (jar.length) problems.push(`the browser context holds ${jar.length} cookie(s) after the visit: ${jar.map((c) => c.name).join(', ')}`);
    } finally { await ctx.close(); }
    expectNone(problems);
  });
});

// ================================================================ T-21
describe('T-21 Kazakh glyphs', () => {
  it('T-21 on /kk/ and the three kk pages with most Kazakh text, Chrome draws Kazakh letters in h1, paragraph and list item with Onest or Source Serif 4 [NFR-08]', async () => {
    const { top, counts, paths } = mostKazakhPages();
    console.log(`T-21 Kazakh-letter counts per kk page: ${counts.map((c) => `${c.slug}=${c.n}`).join(', ')}; checked: ${paths.join(' ')}`);
    expect(top).toHaveLength(3);
    const problems = [];
    for (const path of paths) problems.push(...(await glyphProblems(page, server.url, path)));
    expectNone(problems);

    // control: a heading forced into a system font IS reported as a fallback, so the check above is able to fail
    const forced = await glyphControlFonts(page, server.url);
    expect(forced.length, 'platform fonts reported for the control heading').toBeGreaterThan(0);
    expect(forced.every((f) => !f.isCustomFont && !SITE_FONT.test(f.familyName)), `control fonts: ${JSON.stringify(forced)}`).toBe(true);
  });

  it('T-21 the same holds on all seven kk pages [NFR-08]', async () => {
    const problems = [];
    for (const { path } of CONTENT_PAGES.filter((p) => p.lang === 'kk')) problems.push(...(await glyphProblems(page, server.url, path)));
    expectNone(problems);
  });
});
