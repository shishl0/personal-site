// Static checks on dist/, content/ and fixtures: T-01 ... T-09, T-16 (static part), T-17 (local part), T-20, T-23 ... T-27.
// Every title starts with its plan ID (docs/04_test_plan.md) and ends with its acceptance-criterion tags.
// Negative-path tests copy scripts/, src/, assets/ and content/ to a temporary folder and break ONE thing there;
// the real content/ and dist/ are never modified.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { expectNone } from './helpers/assert.mjs';
import { checkConfirmation, hashContentFiles, readConfirmation } from '../scripts/confirm_content.mjs';
import { DEFAULT_SCOPE, scan, scanTree } from '../scripts/privacy_scan.mjs';
import { diffTrees, editContent, hashTree, listFiles, makeTempProject, removeTempProjects, runBuild } from './helpers/build.mjs';
import {
  emptyValueProblems, flatten, get, keyParityProblems, loadContent, placeholderProblemsInContent, placeholderProblemsInTree,
} from './helpers/content.mjs';
import { attr, query, queryAll, readPage, parseHtml, textNodes, textOf, walk } from './helpers/html.mjs';
import {
  DIST, LANGS, LANG_NAMES, PAGES, ROOT, contentPages, expectedHtmlPaths, langOfPath, pagePath,
  pageOfPath, relFileForPath,
} from './helpers/paths.mjs';

const ALL_PATHS = expectedHtmlPaths();
const CONTENT_PAGES = contentPages();
const SITE_URL = (process.env.SITE_URL || '').replace(/\/+$/, '');
const CYRILLIC = /[Ѐ-ӿ]/;
const KAZAKH_SPECIFIC = /[ӘәҒғҚқҢңӨөҰұҮүҺһІі]/;

let site;      // path -> { path, html, root }
let content;   // { kk, ru, en }

beforeAll(() => {
  if (!existsSync(join(DIST, 'index.html'))) throw new Error('dist/ is missing: run "npm run build" first');
  site = {};
  for (const path of ALL_PATHS) {
    const file = join(DIST, relFileForPath(path));
    if (existsSync(file)) site[path] = { path, ...readPage(file) };
  }
  content = loadContent();
});

afterAll(() => removeTempProjects());

const page = (path) => {
  if (!site[path]) throw new Error(`${path}: file missing in dist/`);
  return site[path];
};

// ================================================================ T-01
describe('T-01 build output', () => {
  it('T-01 build writes exactly 23 HTML files (root, 7 x 3, 404) and the assets [AC-25]', () => {
    const files = listFiles(DIST);
    const html = files.filter((f) => f.endsWith('.html')).sort();
    expect(html, 'HTML files in dist/').toEqual(ALL_PATHS.map(relFileForPath).sort());
    expect(html).toHaveLength(23);
    const stray = files.filter((f) => !f.endsWith('.html') && f !== '.htaccess' && !f.startsWith('assets/'));
    expectNone(stray, 'stray file outside assets/ (not HTML, not .htaccess)');
    for (const needed of ['.htaccess', 'assets/site.css', 'assets/favicon.svg']) expect(files, `${needed} is missing`).toContain(needed);
    expect(files.filter((f) => f.endsWith('.woff2')).length, 'number of .woff2 files').toBeGreaterThan(0);
    expect(files.filter((f) => /^assets\/fonts\/LICENSE/.test(f)).length, 'font licence files').toBeGreaterThan(0);
  });

  it('T-01 build is deterministic: two clean builds and the real dist/ are byte-identical [AC-25]', () => {
    const a = makeTempProject();
    const b = makeTempProject();
    const ra = runBuild(a);
    const rb = runBuild(b);
    expect(ra.status, ra.output).toBe(0);
    expect(rb.status, rb.output).toBe(0);
    expect(ra.stdout).toContain('Wrote 23 HTML files');
    const ha = hashTree(join(a, 'dist'));
    const hb = hashTree(join(b, 'dist'));
    expectNone(diffTrees(ha, hb), 'file that differs between two clean builds');
    expectNone(diffTrees(ha, hashTree(DIST)), 'file in the real dist/ that differs from a fresh build (stale dist/? run npm run build)');
  });
});

// ================================================================ T-02
describe('T-02 key parity', () => {
  it('T-02 kk, ru and en have identical key sets and no empty value [AC-18]', () => {
    expectNone(keyParityProblems(content));
    expectNone(emptyValueProblems(content));
    for (const l of LANGS) expect(content[l].meta.lang, `content/${l}.json meta.lang`).toBe(l);
    expect(flatten(content.en).size, 'number of keys').toBeGreaterThan(100);

    // positive control: the same check on a broken in-memory copy must report the key
    const broken = structuredClone(content);
    delete broken.ru.pages.education.h1;
    broken.kk.pages.plans.note = '';
    expect(keyParityProblems(broken).join('\n')).toContain("content/ru.json: key 'pages.education.h1' is missing");
    expect(emptyValueProblems(broken).join('\n')).toContain("content/kk.json: 'pages.plans.note' is empty");
  });

  it('T-02 a removed key makes the build fail and names the file and the key [AC-18]', () => {
    const problems = [];
    const cases = [
      ...LANGS.map((lang) => ({ lang, key: 'pages.education.h1', mutate: (d) => { delete d.pages.education.h1; } })),
      { lang: 'kk', key: 'pages.subjects.items.9.name', mutate: (d) => { d.pages.subjects.items.pop(); } },
      { lang: 'ru', key: 'contact.privacy.3', mutate: (d) => { d.contact.privacy.pop(); } },
    ];
    for (const { lang, key, mutate } of cases) {
      const dir = makeTempProject();
      editContent(dir, lang, mutate);
      const r = runBuild(dir);
      if (r.status !== 1) problems.push(`removing '${key}' from content/${lang}.json: build exit code ${r.status}, expected 1`);
      if (!r.output.includes(`content/${lang}.json`)) problems.push(`removing '${key}' from ${lang}: message does not name content/${lang}.json: ${r.output.slice(0, 300)}`);
      if (!r.output.includes(`'${key}'`)) problems.push(`removing '${key}' from ${lang}: message does not name the key: ${r.output.slice(0, 300)}`);
      if (existsSync(join(dir, 'dist', 'index.html'))) problems.push(`removing '${key}' from ${lang}: a dist/ was written although the content check failed`);
    }
    expectNone(problems);
  });
});

// ================================================================ T-03
describe('T-03 no fact placeholders', () => {
  it('T-03 no [[FACT: placeholder is left in any content file or in dist/ [AC-19]', () => {
    expectNone(placeholderProblemsInContent(content));
    expectNone(placeholderProblemsInTree(DIST));
    for (const p of ALL_PATHS) expect(page(p).html, `${p}: <mark class="fact"> (unresolved placeholder marker)`).not.toContain('class="fact"');

    // positive control: the checkers do see a placeholder
    const broken = structuredClone(content);
    broken.en.pages.plans.note = '[[FACT: what the owner must supply]]';
    expect(placeholderProblemsInContent(broken).join('\n')).toContain("content/en.json: 'pages.plans.note'");
  });
});

// ================================================================ T-04
describe('T-04 page metadata', () => {
  const expectedAlternates = (path) => {
    const slug = pageOfPath(path);
    return slug === null
      ? { kk: '/kk/', ru: '/ru/', en: '/en/', 'x-default': '/' }
      : { kk: pagePath('kk', slug), ru: pagePath('ru', slug), en: pagePath('en', slug), 'x-default': '/' };
  };

  it('T-04 every page has lang, UTF-8, title, description in its script, canonical and four hreflang alternates [AC-05,AC-23]', () => {
    const problems = [];
    for (const path of ALL_PATHS) {
      const { html, root } = page(path);
      const lang = langOfPath(path);
      const htmlEl = query(root, 'html');
      if (attr(htmlEl, 'lang') !== lang) problems.push(`${path}: <html lang="${attr(htmlEl, 'lang')}">, expected "${lang}"`);
      if (!/^<!doctype html>/i.test(html)) problems.push(`${path}: no <!doctype html>`);
      const charset = query(root, 'meta[charset]');
      if (!charset || String(attr(charset, 'charset')).toLowerCase() !== 'utf-8') problems.push(`${path}: <meta charset="utf-8"> missing`);
      else if (html.indexOf('charset') > 1024) problems.push(`${path}: charset declared after the first 1024 bytes`);

      const title = textOf(query(root, 'title') || { children: [] });
      const description = attr(query(root, 'meta[name="description"]'), 'content') || '';
      if (title === '') problems.push(`${path}: empty <title>`);
      if (description.trim() === '') problems.push(`${path}: empty meta description`);

      const slug = pageOfPath(path);
      if (slug !== null) {   // the three content languages are written in their own script
        if (lang === 'en') {
          for (const [what, text] of [['title', title], ['description', description]]) {
            if (CYRILLIC.test(text)) problems.push(`${path}: English ${what} contains Cyrillic letters: ${text}`);
            if (!/[A-Za-z]/.test(text)) problems.push(`${path}: English ${what} has no Latin letters`);
          }
        } else {
          for (const [what, text] of [['title', title], ['description', description]]) {
            if (!CYRILLIC.test(text)) problems.push(`${path}: ${lang} ${what} has no Cyrillic letters: ${text}`);
          }
          if (lang === 'kk' && !KAZAKH_SPECIFIC.test(description)) problems.push(`${path}: Kazakh description has none of the Kazakh letters: ${description}`);
          if (lang === 'ru' && KAZAKH_SPECIFIC.test(`${title} ${description}`)) problems.push(`${path}: Russian title or description contains Kazakh letters`);
        }
        // title and description come from the page's own language file
        if (title !== get(content[lang], `pages.${slug}.title`)) problems.push(`${path}: title differs from content/${lang}.json pages.${slug}.title`);
        if (description !== get(content[lang], `pages.${slug}.description`)) problems.push(`${path}: description differs from content/${lang}.json pages.${slug}.description`);
      } else {   // "/" and "/404.html" are multilingual by design: they name all three languages
        if (path === '/') for (const n of Object.values(LANG_NAMES)) if (!title.includes(n)) problems.push(`${path}: title does not name ${n}`);
      }

      if (path === '/404.html') {
        // an error page must not claim a canonical address or alternates; it asks not to be indexed instead
        if (attr(query(root, 'meta[name="robots"]'), 'content') !== 'noindex') problems.push(`${path}: expected <meta name="robots" content="noindex">`);
        continue;
      }
      const canonicals = queryAll(root, 'link[rel="canonical"]');
      if (canonicals.length !== 1) problems.push(`${path}: ${canonicals.length} canonical links, expected 1`);
      else if (attr(canonicals[0], 'href') !== `${SITE_URL}${path}`) problems.push(`${path}: canonical is "${attr(canonicals[0], 'href')}", expected "${SITE_URL}${path}"`);
      const alts = queryAll(root, 'link[rel="alternate"][hreflang]');
      const got = Object.fromEntries(alts.map((a) => [attr(a, 'hreflang'), attr(a, 'href')]));
      if (alts.length !== 4) problems.push(`${path}: ${alts.length} hreflang alternates, expected 4 (kk, ru, en, x-default)`);
      for (const [code, href] of Object.entries(expectedAlternates(path))) {
        if (got[code] !== `${SITE_URL}${href}`) problems.push(`${path}: hreflang="${code}" points to "${got[code]}", expected "${SITE_URL}${href}"`);
      }
    }
    expectNone(problems);
  });

  it('T-04 titles are unique within each language [AC-05,AC-23]', () => {
    const problems = [];
    for (const lang of LANGS) {
      const seen = new Map();
      for (const { path } of CONTENT_PAGES.filter((p) => p.lang === lang)) {
        const title = textOf(query(page(path).root, 'title'));
        if (seen.has(title)) problems.push(`${path}: title "${title}" is also the title of ${seen.get(title)}`);
        seen.set(title, path);
      }
      if (seen.size !== 7) problems.push(`${lang}: ${seen.size} distinct titles, expected 7`);
    }
    expectNone(problems);
  });
});

// ================================================================ T-05
describe('T-05 language selector', () => {
  it('T-05 language selector links to the same path in the other two languages [AC-03,AC-04]', () => {
    const problems = [];
    for (const { lang, page: slug, path } of CONTENT_PAGES) {
      const { root } = page(path);
      const navs = queryAll(root, 'nav.lang');
      if (navs.length !== 1) { problems.push(`${path}: ${navs.length} nav.lang elements, expected 1`); continue; }
      const nav = navs[0];
      if (attr(nav, 'aria-label') !== get(content[lang], 'ui.langLabel')) problems.push(`${path}: nav.lang aria-label is "${attr(nav, 'aria-label')}", expected content ui.langLabel`);
      const items = queryAll(nav, 'li');
      if (items.length !== 3) { problems.push(`${path}: ${items.length} language items, expected 3`); continue; }
      const current = queryAll(nav, '[aria-current]');
      if (current.length !== 1) problems.push(`${path}: ${current.length} elements with aria-current in the selector, expected 1`);
      LANGS.forEach((l, i) => {
        const li = items[i];
        const kids = li.children.filter((c) => c.type === 'element');
        const el = kids[0];
        if (kids.length !== 1) { problems.push(`${path}: language item ${i + 1} has ${kids.length} elements`); return; }
        const label = get(content[l], 'meta.langName');
        if (textOf(el) !== label) problems.push(`${path}: item ${i + 1} text is "${textOf(el)}", expected "${label}"`);
        if (l === lang) {
          if (el.tag !== 'span') problems.push(`${path}: the current language (${l}) must be a <span>, it is <${el.tag}>`);
          if (attr(el, 'aria-current') !== 'true') problems.push(`${path}: the current language (${l}) lacks aria-current="true"`);
          if ('href' in el.attrs) problems.push(`${path}: the current language (${l}) must not be a link`);
          if (attr(el, 'lang') !== l) problems.push(`${path}: current language span has lang="${attr(el, 'lang')}"`);
        } else {
          if (el.tag !== 'a') problems.push(`${path}: ${l} must be a link, it is <${el.tag}>`);
          if (attr(el, 'href') !== pagePath(l, slug)) problems.push(`${path}: ${l} link goes to "${attr(el, 'href')}", expected "${pagePath(l, slug)}"`);
          if (attr(el, 'hreflang') !== l || attr(el, 'lang') !== l) problems.push(`${path}: ${l} link has lang="${attr(el, 'lang')}" hreflang="${attr(el, 'hreflang')}"`);
          if ('aria-current' in el.attrs) problems.push(`${path}: ${l} link must not carry aria-current`);
        }
      });
    }
    expectNone(problems);
  });
});

// ================================================================ T-06
describe('T-06 root page and no JavaScript', () => {
  it('T-06 root page links /kk/ /ru/ /en/ with lang and hreflang and has no meta refresh [AC-01,AC-02]', () => {
    const { root } = page('/');
    const problems = [];
    for (const l of LANGS) {
      const links = queryAll(root, `main a[href="/${l}/"]`);
      if (links.length !== 1) { problems.push(`/: ${links.length} links to /${l}/, expected 1`); continue; }
      const a = links[0];
      if (attr(a, 'lang') !== l) problems.push(`/: link to /${l}/ has lang="${attr(a, 'lang')}"`);
      if (attr(a, 'hreflang') !== l) problems.push(`/: link to /${l}/ has hreflang="${attr(a, 'hreflang')}"`);
      if (textOf(a) !== LANG_NAMES[l]) problems.push(`/: link to /${l}/ reads "${textOf(a)}", expected "${LANG_NAMES[l]}"`);
    }
    expect(queryAll(root, 'main a'), 'links in <main> of the root page').toHaveLength(3);
    const h1 = query(root, 'h1');
    expect(queryAll(h1, 'span[lang]').map((s) => attr(s, 'lang')), 'languages marked inside the h1').toEqual(LANGS);
    for (const p of ALL_PATHS) {
      const refresh = queryAll(page(p).root, 'meta[http-equiv]').filter((m) => /refresh/i.test(attr(m, 'http-equiv')));
      if (refresh.length) problems.push(`${p}: <meta http-equiv="refresh"> found (no automatic redirect is allowed)`);
    }
    expectNone(problems);
  });

  it('T-06 the site ships no JavaScript file and no <script> element [AC-01,AC-02]', () => {
    const problems = [];
    for (const f of listFiles(DIST)) if (/\.(m?js|cjs|map|wasm)$/i.test(f)) problems.push(`dist/${f}: a script file is shipped`);
    for (const p of ALL_PATHS) {
      const { html, root } = page(p);
      if (queryAll(root, 'script').length) problems.push(`${p}: <script> element found`);
      if (/<script[\s>]/i.test(html)) problems.push(`${p}: "<script" in the source`);
      if (/javascript:/i.test(html)) problems.push(`${p}: javascript: URL found`);
      if (/<noscript/i.test(html)) problems.push(`${p}: <noscript> found (the site must not need it)`);
    }
    expectNone(problems);
  });
});

// ================================================================ T-07
describe('T-07 privacy detector', () => {
  // The fixture values are FAKE and shaped only like the real thing. No real identifier is written anywhere.
  const FAKE_ID = '99X000000';
  const FAKE_PHONE = '+7 000 000 00 00';
  const FAKE_EMAIL = 'fake.person@example.invalid';
  const rulesOf = (text, name = 'fixture.txt') => new Set(scan(text, name).map((f) => f.rule));

  it('T-07 dist/, content/, docs/, src/, README, AGENTS and package.json contain no student ID, IIN, phone, street, grade word or e-mail address [AC-14,AC-29]', () => {
    const { files, findings } = scanTree(DEFAULT_SCOPE, { cwd: ROOT });
    expect(files, 'files scanned').toBeGreaterThan(40);
    const lines = findings.map((f) => `${f.file}:${f.line} [${f.rule}] ${f.excerpt}`);
    expectNone(lines, 'private-detail finding (excerpts are redacted; see scripts/privacy_scan.mjs)');
  });

  it('T-07 positive control: a fake student ID, a fake phone number and a fake e-mail address are flagged [AC-29]', () => {
    const text = `Student: ${FAKE_ID}\nPhone: ${FAKE_PHONE}\nWrite to ${FAKE_EMAIL}\n`;
    const findings = scan(text, 'fixture.txt');
    const rules = new Set(findings.map((f) => f.rule));
    expect(rules.has('student-id'), `student-id not flagged: ${JSON.stringify(findings)}`).toBe(true);
    expect(rules.has('phone'), `phone not flagged: ${JSON.stringify(findings)}`).toBe(true);
    expect(rules.has('email'), `email not flagged: ${JSON.stringify(findings)}`).toBe(true);
    // the same must hold when the text sits inside a docs/ file and inside HTML
    for (const name of ['docs/fixture.md', 'dist/fixture.html', 'content/fixture.json']) {
      const r = rulesOf(text, name);
      for (const rule of ['student-id', 'phone', 'email']) expect(r.has(rule), `${name}: ${rule} not flagged`).toBe(true);
    }
    // the redaction keeps the identifier out of the findings
    expect(JSON.stringify(findings)).not.toContain(FAKE_ID);
    expect(JSON.stringify(findings)).not.toContain(FAKE_EMAIL);
  });

  it('T-07 positive control (review F9): a lower-case or spaced fake ID and a dotted fake phone number are flagged, a version number is not [AC-29]', () => {
    for (const [text, rule] of [['id 99x000000', 'student-id'], ['id 99 X 000000', 'student-id'], ['call 000.000.00.00 now', 'phone'], ['call +7.000.000.00.00 now', 'phone']]) {
      expect(rulesOf(text, 'dist/fixture.html').has(rule), `${JSON.stringify(text)}: ${rule} not flagged`).toBe(true);
    }
    expect(scan('vitest 5.1.2 and node 24.10.0 and puppeteer-core 25.19.0', 'docs/fixture.md'), 'version numbers are no phone numbers').toEqual([]);
  });
  it('T-07 positive control: every other pattern fires on a fake value, and a scan of a temporary folder exits with a finding [AC-29]', () => {
    const cases = {
      'iin-12-digits': 'number 000000000000 here',
      'iin-label': 'ИИН: 000000000000 and IIN 000',
      email: `mail me at ${FAKE_EMAIL}`,
      mailto: '<a href="mailto:x">x</a>',
      phone: 'call 8 (000) 000-00-00 now',
      'letter-grade-percent': 'result A (95%)',
      'street-word': 'lives on a street',
      'grade-word': 'the GPA of the person',
    };
    const problems = [];
    for (const [rule, text] of Object.entries(cases)) {
      if (!rulesOf(text, 'dist/x.html').has(rule)) problems.push(`rule "${rule}" did not fire on: ${text}`);
    }
    // docs/ prose: the same words with a value are flagged
    for (const [rule, text] of Object.entries({ 'street-value': 'дом 12', 'grade-value': 'GPA: 3.9', 'street-name': 'ул. Абая', 'mailto': 'mailto:someone' })) {
      if (!rulesOf(text, 'docs/x.md').has(rule)) problems.push(`docs rule "${rule}" did not fire on: ${text}`);
    }
    for (const w of ['улица Толе би 5', 'көшесі 7', 'проспект Абая', 'мкр 3', 'дом 4', 'кв. 5', 'apt 6', 'd. 7', 'средний балл 4', 'орташа балл 3', 'average mark 90']) {
      if (rulesOf(w, 'dist/x.html').size === 0) problems.push(`nothing flagged for "${w}"`);
    }
    expectNone(problems);

    // the command line: a folder with a fake ID makes it exit 1, a clean folder exits 0
    const dir = makeTempProject();
    writeFileSync(join(dir, 'leak.txt'), `fake ${FAKE_ID}\n`);
    const bad = runNode(dir, ['scripts/privacy_scan.mjs', '.']);
    expect(bad.status, bad.output).toBe(1);
    expect(bad.output).toContain('student-id');
    expect(bad.output, 'the CLI must not print the identifier').not.toContain(FAKE_ID);
    const good = runNode(dir, ['scripts/privacy_scan.mjs', 'content']);
    expect(good.status, good.output).toBe(0);
  });

  it('T-07 clean fixture and the allow-list (years, versions, ISO dates, sha256, plain prose about the policy) produce no findings [AC-29]', () => {
    const clean = [
      'Kanat Bizhan studies at KBTU in Almaty since 2024. Route: 2024–2026, then next.',
      'Packages: puppeteer-core@25.19.0, vitest 5.1.2, node v24.10.0, Chrome 158.0.8127.108.',
      'Built on 2026-12-06 14:56:00 and 2026-12-06T14:56:00Z, deadline 6 December 2026, 23:59:59.',
      'sha256 29dcee12f0d9a3a25b83f3b2041b702e804730c7bff3428329d3e6a0210301e5 and 1ad40e960cada2339285b17f3886e0c7bff',
      'unicode-range: U+0460-052F, U+1C80-1C8A; viewBox="0 0 1000 180"; stroke-dasharray: 100; width: 44px',
      'Page weight 114.8 KB, limit 200 KB, 12 requests, 23 pages, 138 keys.',
    ].join('\n');
    expect(scan(clean, 'dist/ok.html')).toEqual([]);
    expect(scan(clean, 'docs/ok.md')).toEqual([]);
    // policy prose in docs/ is allowed, the same bare words are not allowed in the site output
    const prose = 'The site shows no GPA, no street address, no phone number and no `mailto:` link; there is no IIN here.';
    expect(scan(prose, 'docs/policy.md'), 'docs prose').toEqual([]);
    expect(scan(prose, 'dist/policy.html').map((f) => f.rule).sort(), 'the same words in the site output').toEqual(expect.arrayContaining(['grade-word', 'mailto', 'street-word']));
  });
});

function runNode(cwd, args) {
  const r = spawnSync(process.execPath, args, { cwd, encoding: 'utf8' });
  return { status: r.status, output: `${r.stdout || ''}${r.stderr || ''}` };
}

// ================================================================ T-08
/** Problems that a Content-Security-Policy of `default-src 'self'` would turn into blocked content. */
function cspProblems(name, html) {
  const problems = [];
  const root = parseHtml(html);
  walk(root, (n) => {
    if (n.type !== 'element') return;
    if (n.tag === 'script') problems.push(`${name}: <script> element (inline or external)`);
    if (n.tag === 'style') problems.push(`${name}: <style> element (inline style)`);
    if (n.tag === 'iframe' || n.tag === 'object' || n.tag === 'embed') problems.push(`${name}: <${n.tag}> element`);
    for (const [k, v] of Object.entries(n.attrs)) {
      if (k === 'style') problems.push(`${name}: style="" attribute on <${n.tag}>`);
      if (/^on[a-z]+$/.test(k)) problems.push(`${name}: inline event handler ${k} on <${n.tag}>`);
      if (/^\s*javascript:/i.test(v)) problems.push(`${name}: javascript: URL in ${k} on <${n.tag}>`);
      if (k === 'src' && !/^\/(?!\/)/.test(v)) problems.push(`${name}: <${n.tag} src="${v}"> is not a root-relative same-origin path`);
      if (n.tag === 'link' && k === 'href' && !['canonical', 'alternate'].includes(n.attrs.rel) && !/^\/(?!\/)/.test(v)) {
        problems.push(`${name}: <link rel="${n.attrs.rel}" href="${v}"> is not a root-relative same-origin path`);
      }
    }
  });
  return problems;
}

describe('T-08 CSP compatibility', () => {
  it('T-08 no inline script, inline handler or style attribute, and no external URL in an asset reference [AC-27,NFR-05]', () => {
    const problems = [];
    for (const p of ALL_PATHS) problems.push(...cspProblems(p, page(p).html));
    expectNone(problems);

    // positive control: the checker flags each forbidden construct
    const bad = '<html><head><link rel="stylesheet" href="https://cdn.example/x.css"><style>a{}</style></head><body onclick="x()" style="color:red"><script>1</script><img src="//x/y.png"></body></html>';
    const text = cspProblems('fixture', bad).join('\n');
    for (const needle of ['<script> element', '<style> element', 'style="" attribute', 'inline event handler onclick', 'is not a root-relative same-origin path']) {
      expect(text, `control: "${needle}" not flagged`).toContain(needle);
    }
  });

  it('T-08 stylesheet and favicon load nothing from another origin [AC-27,NFR-05]', () => {
    const css = readFileSync(join(DIST, 'assets', 'site.css'), 'utf8');
    const problems = [];
    if (/@import/i.test(css)) problems.push('site.css: @import found');
    for (const m of css.matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g)) {
      if (!/^\/assets\/[\w./-]+$/.test(m[2])) problems.push(`site.css: url(${m[2]}) is not a root-relative asset path`);
      else if (!existsSync(join(DIST, m[2]))) problems.push(`site.css: url(${m[2]}) does not exist in dist/`);
    }
    if (/https?:\/\//i.test(css)) problems.push('site.css: an absolute http(s) URL appears');
    for (const m of css.matchAll(/(?<![\w-])content\s*:\s*([^;}]+)/g)) {
      if (m[1].trim() !== '""') problems.push(`site.css: content: ${m[1].trim()} (text in CSS; AC-24)`);
    }
    const svg = readFileSync(join(DIST, 'assets', 'favicon.svg'), 'utf8');
    if (/<script|href\s*=|xlink:/i.test(svg)) problems.push('favicon.svg: contains a script or a reference');
    expectNone(problems);
  });

  it('T-08 .htaccess delivers the CSP (default-src self), nosniff and the https redirect [AC-27,NFR-05]', () => {
    const htaccess = readFileSync(join(DIST, '.htaccess'), 'utf8');
    const csp = htaccess.match(/Header\s+always\s+set\s+Content-Security-Policy\s+"([^"]+)"/)?.[1];
    expect(csp, 'Content-Security-Policy header line in .htaccess').toBeTruthy();
    const directives = Object.fromEntries(csp.split(';').map((d) => d.trim()).filter(Boolean).map((d) => { const [k, ...v] = d.split(/\s+/); return [k, v.join(' ')]; }));
    expect(directives).toEqual({ 'default-src': "'self'", 'base-uri': "'none'", 'form-action': "'none'", 'frame-ancestors': "'none'" });
    expect(csp).not.toMatch(/unsafe-inline|unsafe-eval|https?:|\*/);
    expect(htaccess).toMatch(/Header\s+always\s+set\s+X-Content-Type-Options\s+"nosniff"/);
    expect(htaccess).toMatch(/RewriteRule\s+\^\s+https:\/\/%\{HTTP_HOST\}%\{REQUEST_URI\}\s+\[L,R=301\]/);
    expect(htaccess).toMatch(/ErrorDocument\s+404\s+\/404\.html/);
  });
});

// ================================================================ T-09
/** Internal references of a page that do not resolve to a file (or fragment) in dist/. */
function brokenReferences(name, root, pages = null) {
  const problems = [];
  const idsOf = (path) => {
    const p = pages?.[path];
    if (!p) return null;
    const ids = new Set();
    walk(p.root, (n) => { if (n.type === 'element' && n.attrs.id) ids.add(n.attrs.id); });
    return ids;
  };
  walk(root, (n) => {
    if (n.type !== 'element') return;
    for (const k of ['href', 'src']) {
      const v = n.attrs[k];
      if (v === undefined || /^(https?:)?\/\//i.test(v) || /^(mailto|tel):/i.test(v)) continue;
      if (v.startsWith('#')) {
        const ids = idsOf(name);
        if (ids && v.length > 1 && !ids.has(v.slice(1))) problems.push(`${name}: <${n.tag} ${k}="${v}"> no element with that id on the page`);
        continue;
      }
      if (!v.startsWith('/')) { problems.push(`${name}: <${n.tag} ${k}="${v}"> is not root-relative`); continue; }
      const [path, fragment] = v.split('#');
      const file = join(DIST, relFileForPath(path.split('?')[0]));
      if (!existsSync(file)) { problems.push(`${name}: <${n.tag} ${k}="${v}"> does not exist in dist/`); continue; }
      if (fragment) {
        const target = path.endsWith('/') ? path : null;
        const ids = target && pages?.[target] ? idsOf(target) : null;
        if (ids && !ids.has(fragment)) problems.push(`${name}: <${n.tag} ${k}="${v}"> the target page has no element with id "${fragment}"`);
      }
    }
  });
  return problems;
}

describe('T-09 links, landmarks and skip link', () => {
  it('T-09 every internal href and src resolves to a file in dist/ [NFR-02,AC-25]', () => {
    const problems = [];
    for (const p of ALL_PATHS) problems.push(...brokenReferences(p, page(p).root, site));
    expectNone(problems);
    // positive control
    const fixture = parseHtml('<a href="/zzz/">x</a><img src="/assets/nope.png"><a href="/en/contact/#nope">y</a>');
    const found = brokenReferences('fixture', fixture, site).join('\n');
    expect(found).toContain('/zzz/');
    expect(found).toContain('/assets/nope.png');
    expect(found).toContain('id "nope"');
  });

  it('T-09 every page has one h1, one main, labelled navs, unique ids, named links and the skip link first [NFR-02,AC-11,AC-25]', () => {
    const problems = [];
    for (const p of ALL_PATHS) {
      const { root } = page(p);
      const isContent = pageOfPath(p) !== null;
      const h1 = queryAll(root, 'h1');
      if (h1.length !== 1) problems.push(`${p}: ${h1.length} <h1>, expected 1`);
      else if (textOf(h1[0]) === '') problems.push(`${p}: empty <h1>`);
      const mains = queryAll(root, 'main');
      if (mains.length !== 1) problems.push(`${p}: ${mains.length} <main>, expected 1`);
      else if (attr(mains[0], 'id') !== 'main' || attr(mains[0], 'tabindex') !== '-1') problems.push(`${p}: <main> must be id="main" tabindex="-1"`);
      if (queryAll(root, 'header').length !== 1) problems.push(`${p}: expected exactly one <header>`);
      if (queryAll(root, 'footer').length !== 1) problems.push(`${p}: expected exactly one <footer>`);
      // navigation landmarks: the 21 content pages have the navs; the root and the 404 page have none (the choice of
      // language is a plain list), so for them the rule is only "every nav that exists has a label"
      const navs = queryAll(root, 'nav');
      if (isContent && navs.length < 4) problems.push(`${p}: ${navs.length} <nav> elements, expected at least 4 (menu, desktop, language, pager)`);
      for (const nav of navs) if (!(attr(nav, 'aria-label') || '').trim()) problems.push(`${p}: a <nav class="${attr(nav, 'class') || ''}"> has no aria-label`);
      // skip link: the first focusable element in document order
      const body = query(root, 'body');
      let first = null;
      walk(body, (n) => { if (!first && n.type === 'element' && n !== body && matchesFocusable(n)) first = n; });
      if (!first || first.tag !== 'a' || !(attr(first, 'class') || '').split(/\s+/).includes('skip-link') || attr(first, 'href') !== '#main') {
        problems.push(`${p}: the first focusable element is not a.skip-link[href="#main"] (it is <${first?.tag} ${JSON.stringify(first?.attrs)}>)`);
      } else if (textOf(first) === '') problems.push(`${p}: the skip link has no text`);
      // unique ids and links that have a name
      const ids = new Map();
      walk(root, (n) => { if (n.type === 'element' && n.attrs.id) ids.set(n.attrs.id, (ids.get(n.attrs.id) || 0) + 1); });
      for (const [id, n] of ids) if (n > 1) problems.push(`${p}: id "${id}" is used ${n} times`);
      for (const a of queryAll(root, 'a[href]')) if (textOf(a) === '' && !attr(a, 'aria-label')) problems.push(`${p}: <a href="${attr(a, 'href')}"> has no text`);
      // the site's headings never skip a level
      const levels = [];
      walk(root, (n) => { if (n.type === 'element' && /^h[1-6]$/.test(n.tag)) levels.push(Number(n.tag[1])); });
      levels.forEach((lv, i) => { if (i > 0 && lv - levels[i - 1] > 1) problems.push(`${p}: heading level jumps from h${levels[i - 1]} to h${lv}`); });
    }
    expectNone(problems);
  });
});

function matchesFocusable(n) {
  if (n.tag === 'a') return 'href' in n.attrs;
  if (['button', 'input', 'select', 'textarea', 'summary'].includes(n.tag)) return true;
  if ('tabindex' in n.attrs) return Number(n.attrs.tabindex) >= 0;
  return false;
}

// ================================================================ T-16 (static part)
describe('T-16 contact page and external links (static)', () => {
  const projectUrls = () => {
    const urls = [];
    for (const l of LANGS) for (const it of content[l].pages.projects.items) if (it.public === true) urls.push(it.url);
    return new Set(urls);
  };

  it('T-16 contact page has one GitHub profile link with rel noopener noreferrer, the privacy text, no mailto and no form [AC-14,AC-15,AC-22]', () => {
    const problems = [];
    for (const lang of LANGS) {
      const path = pagePath(lang, 'contact');
      const { root, html } = page(path);
      const profile = queryAll(root, 'a[href="https://github.com/shishl0"]');
      if (profile.length !== 1) problems.push(`${path}: ${profile.length} links to https://github.com/shishl0, expected exactly 1`);
      const links = queryAll(root, 'ul.contact-links a');
      const expected = content[lang].contact.links;
      if (links.length !== expected.length) problems.push(`${path}: ${links.length} contact links, content has ${expected.length}`);
      links.forEach((a, i) => {
        if (attr(a, 'href') !== expected[i]?.url) problems.push(`${path}: contact link ${i + 1} goes to ${attr(a, 'href')}, content says ${expected[i]?.url}`);
        if (attr(a, 'rel') !== 'noopener noreferrer') problems.push(`${path}: contact link ${i + 1} has rel="${attr(a, 'rel')}"`);
        if (!/^https:\/\/github\.com\//.test(attr(a, 'href'))) problems.push(`${path}: contact link ${i + 1} is not a GitHub address`);
      });
      if (queryAll(root, 'a[href]').filter((a) => /^(mailto|tel):/i.test(attr(a, 'href'))).length) problems.push(`${path}: mailto: or tel: link found`);
      if (/mailto:|@/.test(html)) problems.push(`${path}: the source contains "mailto:" or an at sign`);
      if (queryAll(root, 'form, input, textarea, select, button').length) problems.push(`${path}: a form control is present`);
      // privacy statement in the page language
      const privacy = query(root, 'section#privacy');
      if (!privacy) { problems.push(`${path}: no section#privacy`); continue; }
      if (textOf(query(privacy, 'h2')) !== content[lang].contact.privacyHeading) problems.push(`${path}: privacy heading differs from content`);
      const paragraphs = queryAll(privacy, 'p').map(textOf);
      if (JSON.stringify(paragraphs) !== JSON.stringify(content[lang].contact.privacy.map((s) => s.replace(/\s+/g, ' ').trim()))) {
        problems.push(`${path}: privacy paragraphs differ from content/${lang}.json contact.privacy`);
      }
      if (lang !== 'en' && !CYRILLIC.test(paragraphs.join(' '))) problems.push(`${path}: privacy text is not Cyrillic`);
      if (lang === 'en' && CYRILLIC.test(paragraphs.join(' '))) problems.push(`${path}: English privacy text contains Cyrillic`);
    }
    expectNone(problems);
  });

  it('T-16 the only external links on the whole site are GitHub links and links of public projects, all with rel noopener noreferrer [AC-15,AC-22]', () => {
    const allowed = new Set([...LANGS.flatMap((l) => content[l].contact.links.map((x) => x.url)), ...projectUrls()]);
    const problems = [];
    let seen = 0;
    for (const p of ALL_PATHS) {
      for (const a of queryAll(page(p).root, 'a[href]')) {
        const href = attr(a, 'href');
        if (!/^(https?:)?\/\//i.test(href)) continue;
        seen += 1;
        if (!allowed.has(href)) problems.push(`${p}: external link ${href} is neither a contact link nor a public project`);
        if (!/^https:\/\/github\.com\/shishl0(\/|$)/.test(href)) problems.push(`${p}: external link ${href} is not a GitHub link of the owner`);
        const rel = (attr(a, 'rel') || '').split(/\s+/);
        if (!rel.includes('noopener') || !rel.includes('noreferrer')) problems.push(`${p}: ${href} lacks rel="noopener noreferrer"`);
      }
    }
    expect(seen, 'external links found').toBeGreaterThan(0);
    expectNone(problems);
  });

  it('T-16 project fixtures: public:false renders no <a>, public:true renders a link with rel noopener noreferrer, mixed decisions fail [AC-22]', () => {
    const dir = makeTempProject();
    const url0 = content.en.pages.projects.items[0].url;
    const url1 = content.en.pages.projects.items[1].url;
    for (const l of LANGS) editContent(dir, l, (d) => { d.pages.projects.items[0].public = false; });
    const r = runBuild(dir);
    expect(r.status, r.output).toBe(0);
    for (const l of LANGS) {
      const root = parseHtml(readFileSync(join(dir, 'dist', l, 'projects', 'index.html'), 'utf8'));
      const anchors = queryAll(root, '.items a');
      expect(anchors.map((a) => attr(a, 'href')), `${l}: links in the project list`).toEqual([url1]);
      expect(attr(anchors[0], 'rel')).toBe('noopener noreferrer');
      const names = queryAll(root, '.items dt').map(textOf);
      expect(names[0], `${l}: the private project is still listed as text`).toBe(content[l].pages.projects.items[0].name);
      expect(readFileSync(join(dir, 'dist', l, 'projects', 'index.html'), 'utf8'), `${l}: private project url must not appear`).not.toContain(url0);
    }
    // a decision that differs between the languages stops the build
    const dir2 = makeTempProject();
    editContent(dir2, 'ru', (d) => { d.pages.projects.items[0].public = false; });
    const r2 = runBuild(dir2);
    expect(r2.status, r2.output).toBe(1);
    expect(r2.output).toContain('pages.projects.items.0');
    // a public project needs an https address
    const dir3 = makeTempProject();
    for (const l of LANGS) editContent(dir3, l, (d) => { d.pages.projects.items[1].url = 'http://example.invalid/x'; });
    const r3 = runBuild(dir3);
    expect(r3.status, r3.output).toBe(1);
    expect(r3.output).toContain('pages.projects.items.1.url');
  });
});

// ================================================================ T-17 (local part)
describe('T-17 404 page (local)', () => {
  it('T-17 404.html links to /kk/ /ru/ /en/ and uses root-relative asset paths [AC-16]', () => {
    const { root, html } = page('/404.html');
    const problems = [];
    for (const l of LANGS) {
      const links = queryAll(root, `main a[href="/${l}/"]`);
      if (links.length !== 1) problems.push(`/404.html: ${links.length} links to /${l}/, expected 1`);
      else if (textOf(links[0]) !== content[l].notFound.homeLink) problems.push(`/404.html: link to /${l}/ reads "${textOf(links[0])}", expected content notFound.homeLink`);
    }
    expect(queryAll(root, 'h1 span[lang]').map((s) => attr(s, 'lang'))).toEqual(LANGS);
    const sheets = queryAll(root, 'link[rel="stylesheet"]');
    expect(sheets.map((s) => attr(s, 'href')), 'stylesheets').toEqual(['/assets/site.css']);
    for (const el of queryAll(root, '[href], [src]')) {
      for (const k of ['href', 'src']) {
        const v = attr(el, k);
        if (v !== undefined && !v.startsWith('/') && !v.startsWith('#') && !/^https?:/.test(v)) problems.push(`/404.html: ${k}="${v}" is not root-relative (the page is served at any depth)`);
      }
    }
    if (/(href|src)="\.\.?\//.test(html)) problems.push('/404.html: relative ../ reference');
    expect(attr(query(root, 'meta[name="robots"]'), 'content')).toBe('noindex');
    expectNone(problems);
    expect(readFileSync(join(DIST, '.htaccess'), 'utf8')).toMatch(/ErrorDocument\s+404\s+\/404\.html/);
  });
});

// ================================================================ T-20
describe('T-20 content edit changes only the edited language', () => {
  it('T-20 one changed value in content/en.json changes only files under en/ [AC-17]', () => {
    const base = makeTempProject();
    expect(runBuild(base).status).toBe(0);
    const baseline = hashTree(join(base, 'dist'));
    expectNone(diffTrees(baseline, hashTree(DIST)), 'file where a fresh build differs from the real dist/ (stale dist/?)');

    const cases = [
      { key: 'pages.education.lead', expectFiles: ['en/education/index.html'], edit: (d) => { d.pages.education.lead += ' (edited by the test)'; } },
      { key: 'nav.plans', expectUnder: 'en/', edit: (d) => { d.nav.plans = 'Plans (edited by the test)'; } },
      { key: 'ui.privacyLink', expectUnder: 'en/', edit: (d) => { d.ui.privacyLink = 'Privacy (edited by the test)'; } },
    ];
    for (const { key, expectFiles, expectUnder, edit } of cases) {
      const dir = makeTempProject();
      editContent(dir, 'en', edit);
      const r = runBuild(dir);
      expect(r.status, r.output).toBe(0);
      const changed = diffTrees(baseline, hashTree(join(dir, 'dist')));
      expect(changed.length, `editing '${key}' changed no file`).toBeGreaterThan(0);
      expectNone(changed.filter((f) => !f.startsWith('en/')), `file outside en/ that changed after editing '${key}' in en.json`);
      if (expectFiles) expect(changed, `files changed by editing '${key}'`).toEqual(expectFiles);
      if (expectUnder) expect(changed.every((f) => f.startsWith(expectUnder))).toBe(true);
    }
    // the same for another language: only kk/ changes
    const dir = makeTempProject();
    editContent(dir, 'kk', (d) => { d.pages.plans.note += ' (edited by the test)'; });
    expect(runBuild(dir).status).toBe(0);
    expect(diffTrees(baseline, hashTree(join(dir, 'dist')))).toEqual(['kk/plans/index.html']);
  });
});

// ================================================================ T-23
describe('T-23 owner confirmation', () => {
  it('T-23 content/owner_confirmation.json holds the SHA-256 of each content file and matches [AC-19b]', () => {
    const confirmation = readConfirmation(ROOT);
    const problems = checkConfirmation(confirmation, ROOT);
    expectNone(problems, 'owner-confirmation problem');
  });

  it('T-23 fixture: a confirmation with a changed hash is rejected and names the file; a correct one is accepted [AC-19b]', () => {
    const dir = makeTempProject();
    const good = { confirmedOn: '2026-12-06', by: 'owner', files: hashContentFiles(dir) };
    expect(checkConfirmation(good, dir), 'a correct confirmation').toEqual([]);

    // 1. a wrong hash for one file
    const wrong = structuredClone(good);
    wrong.files.ru = `${good.files.ru.slice(0, 63)}${good.files.ru.endsWith('0') ? '1' : '0'}`;
    const p1 = checkConfirmation(wrong, dir);
    expect(p1.join('\n')).toContain('content/ru.json');
    expect(p1).toHaveLength(1);

    // 2. the owner confirmed, then somebody edited a file afterwards
    editContent(dir, 'kk', (d) => { d.pages.plans.note += ' changed after confirmation'; });
    const p2 = checkConfirmation(good, dir);
    expect(p2.join('\n')).toContain('content/kk.json');
    expect(p2.join('\n')).toContain('changed since the owner confirmed');
    expect(p2.filter((p) => p.includes('content/ru.json') || p.includes('content/en.json'))).toEqual([]);

    // 3. missing file, malformed hash, wrong author, bad date
    expect(checkConfirmation(null, dir).join('\n')).toContain('owner has not confirmed');
    expect(checkConfirmation({ ...good, files: { ...good.files, en: 'not-a-hash' } }, dir).join('\n')).toContain('files.en');
    expect(checkConfirmation({ ...good, by: 'assistant' }, dir).join('\n')).toContain("'by'");
    expect(checkConfirmation({ ...good, confirmedOn: 'yesterday' }, dir).join('\n')).toContain('confirmedOn');
    expect(checkConfirmation({ confirmedOn: '2026-12-06', by: 'owner' }, dir).join('\n')).toContain('files.kk');

    // 4. the script itself: without --yes it writes nothing. The temporary copy contains the owner's real confirmation once it
    //    exists, so it is removed first; otherwise "nothing was written" could not be observed (found 6 Dec, after the owner confirmed).
    rmSync(join(dir, 'content', 'owner_confirmation.json'), { force: true });
    const dry = runNode(dir, ['scripts/confirm_content.mjs']);
    expect(dry.status, dry.output).toBe(0);
    expect(dry.output).toContain('Dry run');
    expect(existsSync(join(dir, 'content', 'owner_confirmation.json'))).toBe(false);
  });
});

// ================================================================ T-24
describe('T-24 negative-path fixtures executed by the checker', () => {
  const KEY = 'pages.plans.note';

  it('T-24 a missing key is reported as a failure that names the file and the key [AC-17,AC-18,AC-19]', () => {
    const ok = makeTempProject();
    const green = runBuild(ok);
    expect(green.status, `control: the unchanged copy must build\n${green.output}`).toBe(0);
    expect(runBuild(ok, ['--strict']).status, 'control: --strict passes without placeholders').toBe(0);

    const dir = makeTempProject();
    editContent(dir, 'kk', (d) => { delete d.pages.plans.note; });
    const r = runBuild(dir);
    expect(r.status, r.output).toBe(1);
    expect(r.output).toContain('BUILD FAILED');
    expect(r.output).toContain(`content/kk.json: key '${KEY}' is missing`);
    expect(r.output, 'the message says in which files the key exists').toContain('content/ru.json');
  });

  it('T-24 an empty value is reported as a failure that names the file and the key [AC-17,AC-18,AC-19]', () => {
    const problems = [];
    for (const [lang, value] of [['ru', ''], ['en', '   ']]) {
      const dir = makeTempProject();
      editContent(dir, lang, (d) => { d.pages.plans.note = value; });
      const r = runBuild(dir);
      if (r.status !== 1) problems.push(`${lang} value ${JSON.stringify(value)}: exit code ${r.status}, expected 1`);
      if (!r.output.includes(`content/${lang}.json: '${KEY}' is empty`)) problems.push(`${lang}: message does not say "'${KEY}' is empty": ${r.output.slice(0, 300)}`);
    }
    expectNone(problems);
  });

  it('T-24 a leftover [[FACT: placeholder passes a normal build but fails --strict, naming file and key, writing nothing [AC-17,AC-18,AC-19]', () => {
    const lenient = makeTempProject();
    editContent(lenient, 'en', (d) => { d.pages.plans.note = '[[FACT: what the owner plans next]]'; });
    const r1 = runBuild(lenient);
    expect(r1.status, r1.output).toBe(0);
    expect(r1.stdout).toContain('Placeholders [[FACT: ...]] still in content: 1');
    // ... and the T-03 checkers see it in the output of that build and in the content
    expect(placeholderProblemsInTree(join(lenient, 'dist')).join('\n')).toContain('en/plans/index.html');
    expect(placeholderProblemsInContent(loadContent(join(lenient, 'content'))).join('\n')).toContain(`content/en.json: '${KEY}'`);

    const strict = makeTempProject();
    editContent(strict, 'en', (d) => { d.pages.plans.note = '[[FACT: what the owner plans next]]'; });
    const r2 = runBuild(strict, ['--strict']);
    expect(r2.status, r2.output).toBe(1);
    expect(r2.output).toContain('--strict');
    expect(r2.output).toContain('content/en.json: 1');
    expect(r2.output).toContain(KEY);
    expect(existsSync(join(strict, 'dist')), 'nothing may be written when --strict fails').toBe(false);
  });

  it('T-24 an at sign (e-mail address) in a content value stops the build [AC-17,AC-18,AC-19]', () => {
    const dir = makeTempProject();
    editContent(dir, 'en', (d) => { d.pages.plans.note = 'write to someone at host.invalid or someone@host.invalid'; });
    const r = runBuild(dir);
    expect(r.status, r.output).toBe(1);
    expect(r.output).toContain(`content/en.json: '${KEY}' contains the at sign`);
  });
});

// ================================================================ T-25
describe('T-25 AI-use footer', () => {
  const OWNER_WORD = { kk: /иес/i, ru: /владел/i, en: /owner/i };
  const FACT_WORD = { kk: /мәлімет/i, ru: /факт/i, en: /fact/i };

  it('T-25 every page names the AI tool and model and says the owner decides the facts, in the page language [AC-30]', () => {
    const problems = [];
    for (const p of ALL_PATHS) {
      const { root } = page(p);
      const notes = queryAll(root, 'footer.site-footer .ai-note');
      const pageLang = langOfPath(p);
      const slug = pageOfPath(p);
      const expectedLangs = slug === null ? LANGS : [pageLang];
      if (notes.length !== expectedLangs.length) { problems.push(`${p}: ${notes.length} .ai-note paragraphs, expected ${expectedLangs.length}`); continue; }
      notes.forEach((note, i) => {
        const lang = expectedLangs[i];
        const text = textOf(note);
        if (slug === null && attr(note, 'lang') !== lang) problems.push(`${p}: .ai-note ${i + 1} has lang="${attr(note, 'lang')}", expected "${lang}"`);
        if (text !== content[lang].meta.aiNote.replace(/\s+/g, ' ').trim()) problems.push(`${p}: .ai-note (${lang}) differs from content/${lang}.json meta.aiNote`);
        if (!text.includes('Claude Code')) problems.push(`${p}: .ai-note (${lang}) does not name the tool "Claude Code"`);
        if (!text.includes('Claude Sonnet 5.5')) problems.push(`${p}: .ai-note (${lang}) does not name the model "Claude Sonnet 5.5"`);
        if (!OWNER_WORD[lang].test(text) || !FACT_WORD[lang].test(text)) problems.push(`${p}: .ai-note (${lang}) does not say that the owner decides / supplies the facts`);
        if (lang === 'en' ? CYRILLIC.test(text) : !CYRILLIC.test(text)) problems.push(`${p}: .ai-note (${lang}) is in the wrong script`);
      });
    }
    expectNone(problems);
  });
});

// ================================================================ T-26
/** Is `text` made only of pieces from `allowed`, joined by the separators the build uses for composed titles? */
function coveredByContent(text, allowed) {
  const t = text.replace(/\s+/g, ' ').trim();
  if (allowed.has(t)) return true;
  return t.split(/\s+[—·/]\s+/).every((part) => allowed.has(part.trim()));
}

describe('T-26 no hard-coded visible text', () => {
  const stringsOf = (langs) => {
    const set = new Set();
    for (const l of langs) for (const v of flatten(content[l]).values()) if (typeof v === 'string') set.add(v.replace(/\s+/g, ' ').trim());
    // the language selector shows the name of each language in that language, which lives in that language's own file
    for (const l of LANGS) set.add(content[l].meta.langName);
    return set;
  };

  it('T-26 every text node, label and metadata value of every page is found in the page content file [AC-24]', () => {
    const problems = [];
    for (const p of ALL_PATHS) {
      const { root } = page(p);
      const slug = pageOfPath(p);
      const allowed = stringsOf(slug === null ? LANGS : [langOfPath(p)]);
      for (const t of textNodes(root, { skip: ['script', 'style'] })) {
        if (!coveredByContent(t, allowed)) problems.push(`${p}: text "${t.slice(0, 80)}" is not in the content file`);
      }
      walk(root, (n) => {
        if (n.type !== 'element') return;
        for (const k of ['aria-label', 'alt', 'title']) if (k in n.attrs && !coveredByContent(n.attrs[k], allowed)) problems.push(`${p}: ${k}="${n.attrs[k]}" on <${n.tag}> is not in the content file`);
        if (n.tag === 'meta' && n.attrs.name === 'description' && !coveredByContent(n.attrs.content, allowed)) problems.push(`${p}: meta description is not in the content file`);
      });
    }
    expectNone(problems);
  });

  it('T-26 with every content value wrapped in markers, every text node and label of every page carries the markers (nothing is hard-coded) [AC-24]', () => {
    const dir = makeTempProject();
    const OPEN = '⟦';
    const CLOSE = '⟧';
    const wrap = (value, path) => {
      if (typeof value === 'string') return path === 'meta.lang' || path.endsWith('.url') ? value : `${OPEN}${value}${CLOSE}`;
      if (Array.isArray(value)) return value.map((v, i) => wrap(v, path ? `${path}.${i}` : String(i)));
      if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, wrap(v, path ? `${path}.${k}` : k)]));
      return value;
    };
    for (const l of LANGS) editContent(dir, l, (d) => { const w = wrap(d, ''); for (const k of Object.keys(d)) d[k] = w[k]; });
    const r = runBuild(dir);
    expect(r.status, r.output).toBe(0);
    const leftover = (s) => s.replace(new RegExp(`${OPEN}[^${CLOSE}]*${CLOSE}`, 'g'), '').replace(/[\s—·/|-]+/g, '');
    const problems = [];
    for (const path of ALL_PATHS) {
      const root = parseHtml(readFileSync(join(dir, 'dist', relFileForPath(path)), 'utf8'));
      for (const t of textNodes(root)) if (leftover(t) !== '') problems.push(`${path}: text outside content: "${t.slice(0, 80)}"`);
      walk(root, (n) => {
        if (n.type !== 'element') return;
        for (const k of ['aria-label', 'alt', 'title']) if (k in n.attrs && leftover(n.attrs[k]) !== '') problems.push(`${path}: ${k}="${n.attrs[k]}" on <${n.tag}> is hard-coded`);
        if (n.tag === 'meta' && n.attrs.name === 'description' && leftover(n.attrs.content) !== '') problems.push(`${path}: meta description is hard-coded`);
      });
      const hasMarkers = textNodes(root).some((t) => t.includes(OPEN));
      if (!hasMarkers) problems.push(`${path}: no marked text found at all (control failed)`);
    }
    expectNone(problems);
  });

  it('T-26 the home pages have an <ol> of four waypoints and a decorative aria-hidden SVG with no text [AC-20,AC-24]', () => {
    const problems = [];
    for (const { lang, page: slug, path } of CONTENT_PAGES) {
      const { root } = page(path);
      const lists = queryAll(root, 'ol.route');
      const svgs = queryAll(root, 'svg');
      if (slug !== 'home') {
        if (lists.length || svgs.length) problems.push(`${path}: route list or SVG on a page that is not the home page`);
        continue;
      }
      if (lists.length !== 1) { problems.push(`${path}: ${lists.length} ol.route, expected 1`); continue; }
      if (queryAll(lists[0], 'li').length !== 4) problems.push(`${path}: ol.route has ${queryAll(lists[0], 'li').length} items, expected 4`);
      queryAll(lists[0], 'li').forEach((li, i) => {
        const want = `${content[lang].pages.home.route[i].label} ${content[lang].pages.home.route[i].text}`.replace(/\s+/g, ' ');
        if (textOf(li) !== want) problems.push(`${path}: waypoint ${i + 1} text differs from content`);
      });
      if (svgs.length !== 1) { problems.push(`${path}: ${svgs.length} <svg>, expected 1`); continue; }
      const svg = svgs[0];
      if (!(attr(svg, 'class') || '').includes('route-art')) problems.push(`${path}: the svg is not svg.route-art`);
      if (attr(svg, 'aria-hidden') !== 'true') problems.push(`${path}: svg.route-art lacks aria-hidden="true"`);
      if (attr(svg, 'focusable') !== 'false') problems.push(`${path}: svg.route-art lacks focusable="false"`);
      if (queryAll(svg, 'title, desc, text, a').length) problems.push(`${path}: the decorative svg contains title/desc/text/a elements`);
      if (textOf(svg) !== '') problems.push(`${path}: the decorative svg contains text`);
      if (query(svg, '.route-line') === null) problems.push(`${path}: .route-line missing in the svg`);
    }
    expectNone(problems);
  });
});

// ================================================================ T-27
describe('T-27 list content', () => {
  it('T-27 subjects (6-10, each with a description and no grade), interests, plans and the navigation are complete in every language [AC-21,AC-08,AC-06]', () => {
    const problems = [];
    const gradeLike = /\d\s*%|\/\s*100\b|\bGPA\b|\bgrade\b|балл|оценк|\bбаға|\bmark\b/i;
    for (const lang of LANGS) {
      const itemsOf = (slug, selector) => queryAll(page(pagePath(lang, slug)).root, selector);
      // subjects
      const subjects = itemsOf('subjects', 'dl.items .item');
      if (subjects.length < 6 || subjects.length > 10) problems.push(`${pagePath(lang, 'subjects')}: ${subjects.length} subjects, expected 6-10`);
      subjects.forEach((item, i) => {
        const name = textOf(query(item, 'dt'));
        const desc = textOf(query(item, 'dd'));
        if (name === '') problems.push(`${pagePath(lang, 'subjects')}: subject ${i + 1} has no name`);
        if (desc === '') problems.push(`${pagePath(lang, 'subjects')}: subject ${i + 1} (${name}) has no description`);
        if (gradeLike.test(`${name} ${desc}`)) problems.push(`${pagePath(lang, 'subjects')}: subject ${i + 1} (${name}) looks like it carries a grade`);
      });
      // interests: hobbies and activities (achievements say so when there are none), plans: study and career
      const groups = [['interests', 'hobbies'], ['interests', 'activities'], ['plans', 'studyPlans'], ['plans', 'careerPlans']];
      for (const [slug, key] of groups) {
        const expected = content[lang].pages[slug][key];
        const headingId = { hobbies: 'hobbies-heading', activities: 'activities-heading', studyPlans: 'study-heading', careerPlans: 'career-heading' }[key];
        const sections = itemsOf(slug, `section[aria-labelledby="${headingId}"]`);
        if (sections.length !== 1) { problems.push(`${pagePath(lang, slug)}: section for ${key} found ${sections.length} times`); continue; }
        const items = queryAll(sections[0], 'dl.items .item');
        if (items.length < 1) problems.push(`${pagePath(lang, slug)}: no list item in ${key}`);
        if (items.length !== expected.length) problems.push(`${pagePath(lang, slug)}: ${items.length} items in ${key}, content has ${expected.length}`);
        items.forEach((item, i) => {
          if (textOf(query(item, 'dt')) === '' || textOf(query(item, 'dd')) === '') problems.push(`${pagePath(lang, slug)}: item ${i + 1} of ${key} is empty`);
        });
      }
      const none = itemsOf('interests', 'section[aria-labelledby="achievements-heading"] p').map(textOf).join(' ');
      if (none === '') problems.push(`${pagePath(lang, 'interests')}: the achievements section is empty (it must list achievements or say there are none)`);
      // the main navigation of every content page lists the seven pages in the fixed order (AC-06), in both copies
      for (const slug of PAGES) {
        const { root } = page(pagePath(lang, slug));
        for (const sel of ['details.menu nav a', 'nav.nav-main a']) {
          const links = queryAll(root, sel);
          const hrefs = links.map((a) => attr(a, 'href'));
          const expected = PAGES.map((s) => pagePath(lang, s));
          if (JSON.stringify(hrefs) !== JSON.stringify(expected)) problems.push(`${pagePath(lang, slug)}: ${sel} lists ${JSON.stringify(hrefs)}, expected ${JSON.stringify(expected)}`);
          const labels = links.map(textOf);
          const wantLabels = PAGES.map((s) => content[lang].nav[s]);
          if (JSON.stringify(labels) !== JSON.stringify(wantLabels)) problems.push(`${pagePath(lang, slug)}: ${sel} labels ${JSON.stringify(labels)} differ from content nav`);
          const current = links.filter((a) => attr(a, 'aria-current') === 'page').map((a) => attr(a, 'href'));
          if (JSON.stringify(current) !== JSON.stringify([pagePath(lang, slug)])) problems.push(`${pagePath(lang, slug)}: ${sel} aria-current="page" is on ${JSON.stringify(current)}`);
        }
      }
    }
    expectNone(problems);
  });
});

// ================================================================ T-28 (added after the code review, finding F3)
describe('T-28 education page', () => {
  const MAJOR = { kk: 'Ақпараттық жүйелер', ru: 'Информационные системы', en: 'Information Systems' };
  it('T-28 the education page names KBTU, the major and the enrolment year and says that the previous school is not published, in all three languages [AC-07]', () => {
    const problems = [];
    for (const lang of LANGS) {
      const { root } = page(`/${lang}/education/`);
      const rows = queryAll(root, 'dl.facts > div');
      if (rows.length !== 4) { problems.push(`/${lang}/education/: ${rows.length} fact rows, expected 4`); continue; }
      const text = rows.map((r) => textOf(r));
      if (!text[0].includes('KBTU')) problems.push(`/${lang}/education/: first row does not name KBTU: ${text[0]}`);
      if (!text[1].includes(MAJOR[lang])) problems.push(`/${lang}/education/: second row does not name the major "${MAJOR[lang]}": ${text[1]}`);
      if (!text[2].includes('2024')) problems.push(`/${lang}/education/: third row does not give the year 2024: ${text[2]}`);
      // the fourth row says the school is not published, and gives no school name: it is short and contains no digit
      if (text[3].length > 80 || /\d/.test(text[3])) problems.push(`/${lang}/education/: fourth row is not a short "not published" statement: ${text[3]}`);
      const lead = textOf(query(root, 'p.lead'));
      if (!lead.includes('KBTU')) problems.push(`/${lang}/education/: the lead does not name KBTU`);
    }
    expectNone(problems);
  });
});

// ================================================================ T-29 (added after the code review, findings F5, F7, F12)
describe('T-29 the build refuses bad data and bad output', () => {
  it('T-29 a link-like value in a list other than the projects is never rendered as a link, and a url that is not https stops the build [AC-22,AC-24]', () => {
    const ok = makeTempProject();
    for (const lang of LANGS) {
      editContent(ok, lang, (d) => { d.pages.plans.studyPlans[0].public = true; d.pages.plans.studyPlans[0].url = 'https://example.org/'; });
    }
    const r1 = runBuild(ok);
    expect(r1.status, r1.output).toBe(0);
    const plans = readFileSync(join(ok, 'dist', 'en', 'plans', 'index.html'), 'utf8');
    expect(plans, 'plans must not render a link from public/url').not.toContain('https://example.org/');

    const bad = makeTempProject();
    for (const lang of LANGS) editContent(bad, lang, (d) => { d.pages.plans.studyPlans[0].url = 'javascript:alert(1)'; });
    const r2 = runBuild(bad);
    expect(r2.status, r2.output).toBe(1);
    expect(r2.output).toContain("'pages.plans.studyPlans.0.url' must be an https:// address");
  });

  it('T-29 the output check of the build fails on each kind of bad markup and does not leave a dist/ behind [NFR-05,AC-25]', () => {
    const cases = [
      ['<script>1</script>', 'a <script> element was found'],
      ['<p style="color:red">x</p>', 'inline style found'],
      ['<img src="https://x.invalid/y.png" alt="">', 'third-party resource found'],
      ['<a href="/nope/">x</a>', "link or asset '/nope/' does not exist"],
      ['<a href="javascript:void(0)">x</a>', 'javascript: URL found'],
      ['<iframe src="/"></iframe>', 'forbidden element found'],
    ];
    const problems = [];
    for (const [fragment, message] of cases) {
      const dir = makeTempProject();
      const svg = join(dir, 'src', 'route.svg.html');
      writeFileSync(svg, `${readFileSync(svg, 'utf8')}\n${fragment}\n`);
      const r = runBuild(dir);
      if (r.status !== 1) problems.push(`${fragment}: exit code ${r.status}, expected 1`);
      if (!r.output.includes(message)) problems.push(`${fragment}: message does not contain "${message}": ${r.output.slice(0, 250)}`);
      if (existsSync(join(dir, 'dist'))) problems.push(`${fragment}: a dist/ folder was left behind`);
    }
    expectNone(problems);
  });
});
