// Real Chrome through puppeteer-core, plus the helpers that look only at what is VISIBLE.
import puppeteer from 'puppeteer-core';

export const CHROME_PATH = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

export const DESKTOP = { width: 1280, height: 800 };
export const MOBILE = { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };

export async function launchBrowser() {
  return puppeteer.launch({ executablePath: CHROME_PATH, headless: true });
}

/** A new page in the given context (or the default one) with the viewport set. */
export async function newPage(browserOrContext, viewport = DESKTOP) {
  const page = await browserOrContext.newPage();
  await page.setViewport({ deviceScaleFactor: 1, ...viewport });
  return page;
}

/**
 * Opens a URL, waits for the load event and for the fonts (document.fonts.ready). With { idle: true } it also waits
 * until the network has been quiet for 500 ms (used where every request must be counted). Returns the main response.
 */
export async function open(page, url, { idle = false } = {}) {
  const response = await page.goto(url, { waitUntil: idle ? 'networkidle0' : 'load', timeout: 60000 });   // 60 s: the free host is slow at times
  await page.evaluate(() => document.fonts.ready);
  return response;
}

/**
 * Links (a[href]) that are really visible: rendered, not display:none / visibility:hidden / content-visibility:hidden
 * (closed <details>), with a non-empty box. `scope` is a CSS selector for the container, default the whole document.
 */
export function visibleLinks(page, scope = 'body') {
  return page.evaluate((scopeSelector) => {
    const out = [];
    for (const root of document.querySelectorAll(scopeSelector)) {
      for (const a of root.querySelectorAll('a[href]')) {
        const r = a.getBoundingClientRect();
        const visible = a.checkVisibility({ visibilityProperty: true, contentVisibilityAuto: true }) && r.width > 0 && r.height > 0;
        if (!visible) continue;
        out.push({
          text: a.textContent.replace(/\s+/g, ' ').trim(),
          href: a.getAttribute('href'),
          lang: a.getAttribute('lang'),
          hreflang: a.getAttribute('hreflang'),
          ariaCurrent: a.getAttribute('aria-current'),
          rel: a.getAttribute('rel'),
          box: { x: r.x, y: r.y, width: r.width, height: r.height },
        });
      }
    }
    return out;
  }, scope);
}

/** The visible copy of the main navigation: { which: 'menu'|'desktop'|null, links: [...] } (either closed menu gives []). */
export async function visibleMainNav(page) {
  const menu = await visibleLinks(page, 'details.menu nav');
  const desktop = await visibleLinks(page, 'nav.nav-main');
  if (desktop.length > 0) return { which: 'desktop', links: desktop };
  if (menu.length > 0) return { which: 'menu', links: menu };
  return { which: null, links: [] };
}

/** True when the element matching `selector` exists and is visible. */
export function isVisible(page, selector) {
  return page.evaluate((s) => {
    const el = document.querySelector(s);
    if (!el) return false;
    const r = el.getBoundingClientRect();
    return el.checkVisibility({ visibilityProperty: true, contentVisibilityAuto: true }) && r.width > 0 && r.height > 0;
  }, selector);
}

/** The visible language-selector items (links and the current-language span) with their boxes. */
export function languageSelectorItems(page) {
  return page.evaluate(() => {
    const out = [];
    for (const el of document.querySelectorAll('nav.lang li > a, nav.lang li > span')) {
      const r = el.getBoundingClientRect();
      const visible = el.checkVisibility({ visibilityProperty: true }) && r.width > 0 && r.height > 0;
      out.push({
        tag: el.tagName.toLowerCase(),
        text: el.textContent.trim(),
        href: el.getAttribute('href'),
        lang: el.getAttribute('lang'),
        hreflang: el.getAttribute('hreflang'),
        ariaCurrent: el.getAttribute('aria-current'),
        visible,
        box: { x: r.x, y: r.y, width: r.width, height: r.height },
      });
    }
    return out;
  });
}

/** Runs `fn(page)` for each of many URLs sequentially, collecting the problems the function returns. */
export async function eachPage(page, base, paths, fn) {
  const problems = [];
  for (const path of paths) {
    try {
      const out = await fn(path, `${base}${path}`);
      if (out) problems.push(...[].concat(out));
    } catch (err) {
      problems.push(`${path}: threw ${err.message}`);
    }
  }
  return problems;
}
