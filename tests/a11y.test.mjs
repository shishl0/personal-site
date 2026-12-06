// Accessibility in real Chrome: axe-core (injected from node_modules/axe-core/axe.min.js) on all 23 pages at 1280x800 and
// 390x844, the skip link, and the focus ring of every focusable control. T-15.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { expectNone } from './helpers/assert.mjs';
import { DESKTOP, MOBILE, launchBrowser, newPage } from './helpers/browser.mjs';
import { axeProblems, focusRingProblems, judgeFocusRing, runAxe, skipLinkProblems } from './helpers/browser-checks.mjs';
import { startStaticServer } from './helpers/server.mjs';
import { contentPages, expectedHtmlPaths } from './helpers/paths.mjs';

const ALL_PATHS = expectedHtmlPaths();
const CONTENT_PATHS = contentPages().map((p) => p.path);

let server;
let browser;

beforeAll(async () => {
  server = await startStaticServer();
  browser = await launchBrowser();
});

afterAll(async () => {
  await browser?.close();
  await server?.close();
});

async function eachPath(viewport, paths, fn) {
  const page = await newPage(browser, viewport);
  const problems = [];
  try {
    for (const path of paths) {
      try {
        problems.push(...(await fn(page, path)));
      } catch (err) {
        problems.push(`${path} @${viewport.width}px: threw ${err.message}`);
      }
    }
  } finally {
    await page.close();
  }
  return problems;
}

describe('T-15 accessibility: axe-core', () => {
  it('T-15 axe-core reports 0 violations on all 23 pages at 1280x800 [AC-13]', async () => {
    const problems = await eachPath(DESKTOP, ALL_PATHS, (page, path) => axeProblems(page, server.url, path, DESKTOP));
    expectNone(problems);
  });

  it('T-15 axe-core reports 0 violations on all 23 pages at 390x844 [AC-13]', async () => {
    const problems = await eachPath(MOBILE, ALL_PATHS, (page, path) => axeProblems(page, server.url, path, MOBILE));
    expectNone(problems);
  });

  it('T-15 axe-core reports 0 violations on the 21 content pages at 390x844 with the menu open [AC-13]', async () => {
    const problems = await eachPath(MOBILE, CONTENT_PATHS, (page, path) => axeProblems(page, server.url, path, MOBILE, { openMenu: true }));
    expectNone(problems);
  });

  it('T-15 positive control: axe-core in this setup does report a violation on a page without alt text and without a language [AC-13]', async () => {
    const page = await newPage(browser, DESKTOP);
    try {
      await page.setContent('<!doctype html><html><head><title>x</title></head><body><img src="data:image/gif;base64,R0lGODlhAQABAAAAACw="><a href="#"></a></body></html>');
      const ids = (await runAxe(page)).violations.map((v) => v.id);
      expect(ids, 'rules reported on the broken fixture').toEqual(expect.arrayContaining(['image-alt', 'html-has-lang', 'link-name']));
    } finally {
      await page.close();
    }
  });
});

describe('T-15 accessibility: keyboard', () => {
  it('T-15 the first Tab stop is the visible skip link and Enter moves focus to main, on all 23 pages at 1280 and 390 px [AC-11]', async () => {
    const problems = [
      ...(await eachPath(DESKTOP, ALL_PATHS, (page, path) => skipLinkProblems(page, server.url, path, DESKTOP))),
      ...(await eachPath(MOBILE, ALL_PATHS, (page, path) => skipLinkProblems(page, server.url, path, MOBILE))),
    ];
    expectNone(problems);
  });

  it('T-15 every focused control on all 23 pages at 1280 px shows an outline of at least 2 px (not none) with at least 3:1 contrast [AC-12]', async () => {
    const problems = await eachPath(DESKTOP, ALL_PATHS, (page, path) => focusRingProblems(page, server.url, path, DESKTOP));
    expectNone(problems);
  });

  it('T-15 every focused control on all 23 pages at 390 px, with the menu closed and then opened by keyboard, shows an outline of at least 2 px [AC-12]', async () => {
    const closed = await eachPath(MOBILE, ALL_PATHS, (page, path) => focusRingProblems(page, server.url, path, MOBILE));
    const open = await eachPath(MOBILE, CONTENT_PATHS, (page, path) => focusRingProblems(page, server.url, path, MOBILE, { openMenu: true }));
    expectNone([...closed, ...open]);
  });

  it('T-15 positive control: a link whose outline is removed is reported by the focus-ring check [AC-12]', async () => {
    const page = await newPage(browser, DESKTOP);
    try {
      await page.setContent('<!doctype html><html lang="en"><head><title>x</title><style>a:focus{outline:none}</style></head><body><a href="#a">one</a> <a href="#b">two</a> <a href="#c">three</a></body></html>');
      const problems = await judgeFocusRing(page, 'fixture');
      expect(problems.join('\n')).toMatch(/shows outline none/);
    } finally {
      await page.close();
    }
  });
});
