// The deployed site (T-22) and the repeats of T-04, T-09, T-10, T-12, T-15, T-17 and T-21 on the public URL.
// Runs ONLY when the environment variable BASE_URL is set to an http(s) address, e.g.   BASE_URL=https://example.invalid npm run test:deployed
// Everything goes through real Chrome (a free host may answer scripts and curl with a security-check page).
//
// Optional: ALLOWED_HOST_COOKIES=name1,name2 lists cookies that the HOST (not the site) sets and that are already disclosed as
// a deviation (D-01); any other cookie fails T-22.
import { connect } from 'node:tls';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { expectNone } from './helpers/assert.mjs';
import { DESKTOP, MOBILE, launchBrowser, newPage, open } from './helpers/browser.mjs';
import {
  REQUEST_LIMIT, WEIGHT_LIMIT, axeProblems, focusRingProblems, glyphProblems, languageSwitchProblems, linkProblems, measurePage,
  metadataProblems, mostKazakhPages, notFoundProblems, skipLinkProblems,
} from './helpers/browser-checks.mjs';
import { securityHeadersFrom } from './helpers/server.mjs';
import { ROOT, contentPages, expectedHtmlPaths } from './helpers/paths.mjs';

// Vitest replaces process.env.BASE_URL by "/" inside the tests; vitest.config.mjs therefore passes the user's value on as
// DEPLOYED_BASE_URL. BASE_URL itself is used when it still holds an address (another runner).
const fromEnv = [process.env.DEPLOYED_BASE_URL, process.env.BASE_URL].find((v) => /^https?:\/\//i.test(v || '')) || '';
const BASE = fromEnv.trim().replace(/\/+$/, '');
const ALL_PATHS = expectedHtmlPaths();
const CONTENT_PATHS = contentPages().map((p) => p.path);
const kb = (n) => `${(n / 1024).toFixed(1)} KB`;

describe.skipIf(!BASE)('T-22 deployed site', () => {
  let browser;

  beforeAll(async () => {
    browser = await launchBrowser();
  });

  afterAll(async () => {
    await browser?.close();
  });

  // The host answers pages with "Cache-Control: no-cache", so a second visit in the same browser is a conditional request that the
  // host answers with 304 (no body, no content-type). The checks below want the real answer, so the HTTP cache is switched off.
  async function livePage(viewport) {
    const page = await newPage(browser, viewport);
    await page.setCacheEnabled(false);
    return page;
  }

  async function eachPath(viewport, paths, fn) {
    const page = await livePage(viewport);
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

  // ------------------------------------------------------------ T-22 itself
  it('T-22 BASE_URL is an https address and its certificate is valid and not expired [AC-27]', async () => {
    const url = new URL(BASE);
    expect(url.protocol, 'BASE_URL must be https://').toBe('https:');
    const info = await new Promise((resolve, reject) => {
      const socket = connect({ host: url.hostname, port: Number(url.port) || 443, servername: url.hostname, rejectUnauthorized: true }, () => {
        const cert = socket.getPeerCertificate();
        resolve({ authorized: socket.authorized, error: socket.authorizationError, validTo: cert.valid_to, validFrom: cert.valid_from, subject: cert.subject?.CN, alt: cert.subjectaltname });
        socket.end();
      });
      socket.on('error', reject);
      socket.setTimeout(15000, () => { socket.destroy(new Error('TLS connection timed out')); });
    });
    expect(info.authorized, `certificate not accepted: ${info.error}`).toBe(true);
    const daysLeft = (Date.parse(info.validTo) - Date.now()) / 86400000;
    console.log(`T-22 certificate: subject ${info.subject}, valid ${info.validFrom} to ${info.validTo} (${daysLeft.toFixed(0)} days left)`);
    expect(daysLeft, 'certificate expired or about to expire').toBeGreaterThan(0);
  });

  it('T-22 http:// redirects to https:// [AC-27]', async () => {
    const httpUrl = `http://${new URL(BASE).host}/`;
    const page = await livePage(DESKTOP);
    // The host's browser check may reload the page once more (to ?i=1), so the redirect is looked for in the FIRST answer to the
    // http:// request, not in the request chain of the last page.
    const documents = [];
    page.on('response', (r) => { if (r.request().resourceType() === 'document') documents.push({ status: r.status(), url: r.url(), location: r.headers().location || '' }); });
    try {
      await page.goto(httpUrl, { waitUntil: 'load', timeout: 60000 });
      expect(new URL(page.url()).protocol, `${httpUrl} ended on ${page.url()}`).toBe('https:');
      const first = documents[0];
      expect(first?.url, 'the first answer must be to the http:// address').toBe(httpUrl);
      expect([301, 302, 307, 308], `first hop status ${first?.status}`).toContain(first?.status);
      expect(first?.location || '', 'Location of the first hop').toMatch(/^https:\/\//);
    } finally {
      await page.close();
    }
  });

  it('T-22 all 23 URLs return status 200 [AC-25]', async () => {
    const problems = [];
    const page = await livePage(DESKTOP);
    try {
      for (const path of ALL_PATHS) {
        const response = await page.goto(`${BASE}${path}`, { waitUntil: 'load', timeout: 60000 });
        if (response.status() !== 200) problems.push(`${path}: status ${response.status()}`);
        const title = await page.title();
        if (!title) problems.push(`${path}: empty title (a host security page instead of the site?)`);
      }
    } finally {
      await page.close();
    }
    expectNone(problems);
  });

  it('T-22 security headers (CSP, nosniff, referrer policy, permissions policy) are present on pages, assets and the 404 answer [AC-27]', async () => {
    const wanted = securityHeadersFrom(join(ROOT, 'src', 'htaccess.txt'));
    expect(Object.keys(wanted).length, 'headers parsed from src/htaccess.txt').toBeGreaterThanOrEqual(4);
    const problems = [];
    const page = await livePage(DESKTOP);
    try {
      for (const path of ['/', '/en/', '/kk/contact/', '/zzz']) {
        const response = await page.goto(`${BASE}${path}`, { waitUntil: 'load', timeout: 60000 });
        const headers = response.headers();
        for (const [name, value] of Object.entries(wanted)) {
          if ((headers[name.toLowerCase()] || '') !== value) problems.push(`${path} (status ${response.status()}): header ${name} is "${headers[name.toLowerCase()] || ''}", expected "${value}"`);
        }
        if (!/^text\/html/.test(headers['content-type'] || '')) problems.push(`${path}: content-type ${headers['content-type']}`);
        if (!/utf-8/i.test(headers['content-type'] || '')) problems.push(`${path}: content-type does not name utf-8 (${headers['content-type']})`);
      }
      // assets are fetched from inside a loaded page (navigating to a font file would start a download)
      await page.goto(`${BASE}/en/`, { waitUntil: 'load', timeout: 60000 });
      for (const [path, type] of [['/assets/site.css', /^text\/css/], ['/assets/favicon.svg', /^image\/svg\+xml/], ['/assets/fonts/onest-latin-400-normal.woff2', /font\/woff2|application\/font-woff2/]]) {
        const r = await page.evaluate(async (u) => { const x = await fetch(u, { cache: 'no-store' }); return { status: x.status, headers: Object.fromEntries(x.headers) }; }, `${BASE}${path}`);
        if (r.status !== 200) problems.push(`${path}: status ${r.status}`);
        if (!type.test(r.headers['content-type'] || '')) problems.push(`${path}: content-type ${r.headers['content-type']}`);
        for (const [name, value] of Object.entries(wanted)) {
          if ((r.headers[name.toLowerCase()] || '') !== value) problems.push(`${path}: header ${name} is "${r.headers[name.toLowerCase()] || ''}", expected "${value}"`);
        }
      }
    } finally {
      await page.close();
    }
    expectNone(problems);
  });

  it('T-22 the root page does not redirect, and after visiting all pages the host and the site set no cookie, no storage entry and make no third-party request [AC-02,AC-28]', async () => {
    const allowed = (process.env.ALLOWED_HOST_COOKIES || '').split(',').map((s) => s.trim()).filter(Boolean);
    const ctx = await browser.createBrowserContext();
    const problems = [];
    try {
      const page = await newPage(ctx, DESKTOP);
      const origin = new URL(BASE).origin;
      page.on('request', (r) => { if (/^https?:/.test(r.url()) && new URL(r.url()).origin !== origin) problems.push(`request leaves the origin: ${r.url()}`); });
      const rootResponse = await page.goto(`${BASE}/`, { waitUntil: 'load', timeout: 60000 });
      if (rootResponse.request().redirectChain().length) problems.push('/ redirected');
      if (new URL(page.url()).pathname !== '/') problems.push(`/ ended on ${page.url()}`);
      for (const path of [...ALL_PATHS, '/zzz']) {
        await open(page, `${BASE}${path}`);
        const s = await page.evaluate(() => ({ cookie: document.cookie, local: localStorage.length, session: sessionStorage.length }));
        if (s.local || s.session) problems.push(`${path}: localStorage ${s.local}, sessionStorage ${s.session}`);
      }
      const names = (await ctx.cookies()).map((c) => c.name);
      console.log(`T-22 cookies after visiting all pages: ${names.length ? names.join(', ') : '(none)'}`);
      for (const n of names) if (!allowed.includes(n)) problems.push(`cookie "${n}" is set (host or site). If the host sets it, record it as deviation D-01 and rerun with ALLOWED_HOST_COOKIES=${n}`);
    } finally {
      await ctx.close();
    }
    expectNone(problems);
  });

  // ------------------------------------------------------------ repeats
  it('T-04 (deployed) every page has lang, UTF-8, title, description, absolute canonical and four hreflang alternates [AC-05,AC-23]', async () => {
    const problems = await eachPath(DESKTOP, ALL_PATHS, (page, path) => metadataProblems(page, BASE, path, { requireAbsolute: true }));
    expectNone(problems);
  });

  it('T-09 (deployed) every internal link and asset of every page answers 200, one h1, one main, a skip link [AC-25]', async () => {
    const problems = await eachPath(DESKTOP, ALL_PATHS, (page, path) => linkProblems(page, BASE, path));
    expectNone(problems);
  });

  it('T-10 (deployed) each page loaded cold transfers at most 200 KB; the site itself makes at most 12 requests, all to its own origin; the host adds at most 2 [AC-26,AC-28]', async () => {
    // The free host runs a browser check on the first visit of a browser: it answers the page with a small script page, loads
    // its own /aes.js, and reloads the page as ?i=1 (deviation D-01/D-02 in docs/01). Those requests are not requests of the site;
    // they are counted separately, and at most these two (the script and the extra page request) are accepted.
    const problems = [];
    const summary = [];
    for (const path of ALL_PATHS) {
      const m = await measurePage(browser, `${BASE}${path}`);
      const paths = m.requests.map((u) => new URL(u));
      const hostCheck = paths.filter((u) => u.pathname === '/aes.js' || (u.search === '' && paths.some((v) => v.pathname === u.pathname && v.search === '?i=1')));
      const own = m.requests.length - hostCheck.length;
      summary.push(`${path}: ${kb(m.bytes)} in ${m.requests.length} requests (${own} of the site + ${hostCheck.length} of the host's browser check)`);
      if (m.bytes > WEIGHT_LIMIT) problems.push(`${path}: ${kb(m.bytes)} transferred, limit ${kb(WEIGHT_LIMIT)}`);
      if (own > REQUEST_LIMIT) problems.push(`${path}: ${own} requests of the site, limit ${REQUEST_LIMIT}`);
      if (hostCheck.length > 2) problems.push(`${path}: ${hostCheck.length} requests of the host's browser check, at most 2 are explained`);
      if (m.foreign.length) problems.push(`${path}: requests to another origin: ${m.foreign.join(', ')}`);
    }
    console.log(`T-10 (deployed) measurements:\n  ${summary.join('\n  ')}`);
    expectNone(problems);
  });

  it('T-12 (deployed) language switching on all 21 content pages changes URL, lang, title and h1 [AC-03,AC-05]', async () => {
    const problems = [
      ...(await eachPath(DESKTOP, CONTENT_PATHS, (page, path) => languageSwitchProblems(page, BASE, path, DESKTOP))),
      ...(await eachPath(MOBILE, CONTENT_PATHS, (page, path) => languageSwitchProblems(page, BASE, path, MOBILE))),
    ];
    expectNone(problems);
  });

  it('T-15 (deployed) axe-core reports 0 violations on all 23 pages at 1280x800 and 390x844 [AC-13]', async () => {
    const problems = [
      ...(await eachPath(DESKTOP, ALL_PATHS, (page, path) => axeProblems(page, BASE, path, DESKTOP))),
      ...(await eachPath(MOBILE, ALL_PATHS, (page, path) => axeProblems(page, BASE, path, MOBILE))),
    ];
    expectNone(problems);
  });

  it('T-15 (deployed) the first Tab stop is the skip link, it moves focus to main, and focused controls show an outline of at least 2 px [AC-11,AC-12]', async () => {
    const problems = [
      ...(await eachPath(DESKTOP, ALL_PATHS, (page, path) => skipLinkProblems(page, BASE, path, DESKTOP))),
      ...(await eachPath(MOBILE, ALL_PATHS, (page, path) => skipLinkProblems(page, BASE, path, MOBILE))),
      ...(await eachPath(DESKTOP, ALL_PATHS, (page, path) => focusRingProblems(page, BASE, path, DESKTOP))),
      ...(await eachPath(MOBILE, CONTENT_PATHS, (page, path) => focusRingProblems(page, BASE, path, MOBILE, { openMenu: true }))),
    ];
    expectNone(problems);
  });

  it('T-17 (deployed) /zzz and /ru/education/zzz answer status 404 with the styled page and links to /kk/ /ru/ /en/ [AC-16]', async () => {
    const problems = [];
    for (const missing of ['/zzz', '/ru/education/zzz']) problems.push(...(await notFoundProblems(browser, BASE, missing)));
    expectNone(problems);
  });

  it('T-21 (deployed) Kazakh letters are drawn with Onest or Source Serif 4 on the kk pages [NFR-08]', async () => {
    const page = await livePage(DESKTOP);
    const problems = [];
    try {
      for (const path of mostKazakhPages().paths) problems.push(...(await glyphProblems(page, BASE, path)));
    } finally {
      await page.close();
    }
    expectNone(problems);
  });
});
