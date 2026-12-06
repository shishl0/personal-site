// scripts/build.mjs — turns content/<lang>.json + src/ into the static site in dist/.
// Node >= 20, no dependencies (only node:fs, node:path, node:url).
//
//   node scripts/build.mjs             build; reports how many [[FACT: ...]] placeholders remain
//   node scripts/build.mjs --strict    fail (exit 1, nothing written) while any placeholder remains
//   SITE_URL=https://example.com node scripts/build.mjs   optional: absolute canonical/hreflang URLs
//
// Pipeline (see docs/diagrams/class_build.mmd): load content -> validate -> render -> write -> verify.
// Output is deterministic: no timestamps, fixed ordering.

import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const LANGS = ['kk', 'ru', 'en'];                      // order of the language selector
const PAGES = ['home', 'education', 'subjects', 'interests', 'projects', 'plans', 'contact'];   // fixed navigation order
const STRICT = process.argv.includes('--strict');
const PAGE_WEIGHT_LIMIT = 200 * 1024;                   // NFR-06
const PLACEHOLDER = /\[\[FACT:/g;

const ASSET_CSS = '/assets/site.css';
const ASSET_ICON = '/assets/favicon.svg';
const FAVICON_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="#10303A"/>'
  + '<path d="M3 25 L11 15 L16 20 L22 8 L29 25" fill="none" stroke="#F5F8F9" stroke-width="2.5" stroke-linejoin="round"/>'
  + '<circle cx="22" cy="8" r="3" fill="#E0A526"/></svg>\n';

class BuildError extends Error {}

// ---------------------------------------------------------------- helpers
const E = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
// Body text: escaped, and an unresolved placeholder is wrapped in <mark class="fact"> so that it is easy to see.
const H = (s) => E(s).replace(/\[\[FACT:.*?\]\]/g, (m) => `<mark class="fact">${m}</mark>`);

const pagePath = (lang, page) => `/${lang}/${page === 'home' ? '' : `${page}/`}`;

function siteUrl() {
  const raw = (process.env.SITE_URL || '').trim().replace(/\/+$/, '');
  if (raw && !/^https:\/\/[A-Za-z0-9.-]+(:\d+)?$/.test(raw)) {
    throw new BuildError(`SITE_URL must look like https://name.example (origin only, no path); got '${raw}'`);
  }
  return raw;
}
let BASE = '';   // set in main() from SITE_URL
const abs = (path) => BASE + path;

// ---------------------------------------------------------------- ContentStore
const EMPTY = Symbol('empty list or object');

function flatten(value, path, out) {
  if (Array.isArray(value)) {
    if (value.length === 0) out.set(path, EMPTY);
    value.forEach((v, i) => flatten(v, path ? `${path}.${i}` : String(i), out));
  } else if (value !== null && typeof value === 'object') {
    const keys = Object.keys(value);
    if (keys.length === 0) out.set(path, EMPTY);
    for (const k of keys) flatten(value[k], path ? `${path}.${k}` : k, out);
  } else {
    out.set(path, value);
  }
  return out;
}

function loadContent() {
  const store = {};
  for (const lang of LANGS) {
    const file = `content/${lang}.json`;
    const full = join(ROOT, file);
    if (!existsSync(full)) throw new BuildError(`${file}: file not found`);
    let data;
    try {
      data = JSON.parse(readFileSync(full, 'utf8'));
    } catch (err) {
      throw new BuildError(`${file}: not valid JSON (${err.message})`);
    }
    store[lang] = { lang, file, data, flat: flatten(data, '', new Map()) };
  }
  return store;
}

// A reader gives templates checked access to one language file; a missing key names file and key.
function reader(entry, prefix = '') {
  const full = (p) => (p === '' ? prefix : prefix ? `${prefix}.${p}` : p);   // '' = the node itself (items of a list of strings)
  const lookup = (p) => {
    let v = entry.data;
    for (const part of full(p).split('.')) v = v !== null && typeof v === 'object' ? v[part] : undefined;
    return v;
  };
  const fail = (p, what) => { throw new BuildError(`${entry.file}: key '${full(p)}' is missing or is not ${what}`); };
  return {
    lang: entry.lang,
    has: (p) => lookup(p) !== undefined,
    text(p) { const v = lookup(p); if (typeof v !== 'string') fail(p, 'text'); return v; },
    flag(p) { const v = lookup(p); if (typeof v !== 'boolean') fail(p, 'true/false'); return v; },
    each(p) {
      const v = lookup(p);
      if (!Array.isArray(v)) fail(p, 'a list');
      return v.map((_, i) => reader(entry, `${full(p)}.${i}`));
    },
  };
}

// ---------------------------------------------------------------- Validator
function validate(store) {
  const problems = [];

  // 1. every value is non-empty text or true/false; no e-mail address is published (C-03)
  for (const lang of LANGS) {
    const { file, flat } = store[lang];
    for (const [key, value] of flat) {
      if (value === EMPTY) problems.push(`${file}: '${key}' is an empty list or object`);
      else if (typeof value === 'string') {
        if (value.trim() === '') problems.push(`${file}: '${key}' is empty`);
        else if (value.includes('@')) problems.push(`${file}: '${key}' contains the at sign; this site publishes no e-mail address`);
      } else if (typeof value !== 'boolean') {
        problems.push(`${file}: '${key}' must be text or true/false`);
      }
    }
  }

  // 2. identical key sets (arrays included, by index)
  const allKeys = new Set();
  for (const lang of LANGS) for (const key of store[lang].flat.keys()) allKeys.add(key);
  for (const key of [...allKeys].sort()) {
    const present = LANGS.filter((l) => store[l].flat.has(key));
    for (const lang of LANGS) {
      if (!store[lang].flat.has(key)) {
        problems.push(`${store[lang].file}: key '${key}' is missing (it exists in ${present.map((l) => `content/${l}.json`).join(', ')})`);
      }
    }
    const kinds = new Set(present.map((l) => typeof store[l].flat.get(key)));
    if (kinds.size > 1) problems.push(`key '${key}' has different types in the language files`);
  }

  // 3. each file declares its own language
  for (const lang of LANGS) {
    if (store[lang].data?.meta?.lang !== lang) problems.push(`${store[lang].file}: meta.lang must be '${lang}'`);
  }

  // 4. projects: a link only for public projects, https only, same decision in all languages
  const refItems = store.en.data?.pages?.projects?.items;
  if (Array.isArray(refItems)) {
    refItems.forEach((_, i) => {
      const per = LANGS.map((l) => store[l].data?.pages?.projects?.items?.[i]);
      for (const [n, item] of per.entries()) {
        const file = store[LANGS[n]].file;
        if (!item) continue;
        if (typeof item.public !== 'boolean') problems.push(`${file}: 'pages.projects.items.${i}.public' must be true or false`);
        if (item.public === true && !(typeof item.url === 'string' && /^https:\/\/\S+$/.test(item.url))) {
          problems.push(`${file}: 'pages.projects.items.${i}.url' must be an https:// address when 'public' is true`);
        }
      }
      const decisions = new Set(per.map((it) => JSON.stringify([it?.public, it?.url ?? null])));
      if (decisions.size > 1) problems.push(`pages.projects.items.${i}: 'public' and 'url' must be the same in all three language files`);
    });
  }
  // 5. contact links: only https://github.com/... and the same address in all three languages (C-03, AC-15)
  const refLinks = store.en.data?.contact?.links;
  if (Array.isArray(refLinks)) {
    refLinks.forEach((_, i) => {
      const urls = LANGS.map((l) => store[l].data?.contact?.links?.[i]?.url);
      for (const [n, url] of urls.entries()) {
        if (typeof url !== 'string' || !/^https:\/\/github\.com\/[A-Za-z0-9._\/-]+$/.test(url)) {
          problems.push(`${store[LANGS[n]].file}: 'contact.links.${i}.url' must be an https://github.com/... address`);
        }
      }
      if (new Set(urls).size > 1) problems.push(`contact.links.${i}.url must be the same in all three language files`);
    });
  }
  // 6. a key called 'url' is an https:// address in every list (F7 of the code review: no javascript: or http: URL anywhere)
  for (const lang of LANGS) {
    for (const [key, value] of store[lang].flat) {
      if (/(^|\.)url$/.test(key) && typeof value === 'string' && !/^https:\/\/\S+$/.test(value)) {
        problems.push(`${store[lang].file}: '${key}' must be an https:// address`);
      }
    }
  }
  return problems;
}

function placeholders(store) {
  const found = {};
  let total = 0;
  for (const lang of LANGS) {
    found[lang] = [];
    for (const [key, value] of store[lang].flat) {
      if (typeof value === 'string') {
        const n = (value.match(PLACEHOLDER) || []).length;
        for (let i = 0; i < n; i += 1) found[lang].push(key);
        total += n;
      }
    }
  }
  return { found, total };
}

// ---------------------------------------------------------------- Renderer
function head({ title, description, canonical, alternates, noindex }) {
  const lines = [
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${E(title)}</title>`,
    `<meta name="description" content="${E(description)}">`,
  ];
  if (noindex) lines.push('<meta name="robots" content="noindex">');
  if (canonical) lines.push(`<link rel="canonical" href="${E(abs(canonical))}">`);
  for (const [hreflang, path] of alternates || []) lines.push(`<link rel="alternate" hreflang="${hreflang}" href="${E(abs(path))}">`);
  lines.push(`<link rel="icon" href="${ASSET_ICON}" type="image/svg+xml">`, `<link rel="stylesheet" href="${ASSET_CSS}">`);
  return lines.map((l) => `  ${l}`).join('\n');
}

function htmlDocument(lang, headHtml, bodyHtml, bodyClass) {
  return `<!doctype html>\n<html lang="${lang}">\n<head>\n${headHtml}\n</head>\n<body${bodyClass ? ` class="${bodyClass}"` : ''}>\n${bodyHtml}\n</body>\n</html>\n`;
}

function navItems(c, lang, page, pad) {
  return PAGES.map((p) => {
    const current = p === page ? ' aria-current="page"' : '';
    return `<li><a href="${pagePath(lang, p)}"${current}>${E(c.text(`nav.${p}`))}</a></li>`;
  }).join(`\n${pad}`);
}

function languageSwitch(store, c, lang, page) {
  const items = LANGS.map((l) => {
    const name = E(reader(store[l]).text('meta.langName'));
    return l === lang
      ? `<li><span lang="${l}" aria-current="true">${name}</span></li>`
      : `<li><a href="${pagePath(l, page)}" lang="${l}" hreflang="${l}">${name}</a></li>`;
  });
  return `<nav class="lang" aria-label="${E(c.text('ui.langLabel'))}">\n      <ul>\n        ${items.join('\n        ')}\n      </ul>\n    </nav>`;
}

function siteHeader(store, c, lang, page) {
  const label = E(c.text('ui.navLabel'));
  return `  <header class="site-header">
    <a class="site-name" href="/${lang}/">${E(c.text('meta.siteName'))}</a>
    <p class="site-tagline">${E(c.text('meta.siteTagline'))}</p>
    <details class="menu">
      <summary>${E(c.text('ui.menu'))}</summary>
      <nav aria-label="${label}">
        <ul>
          ${navItems(c, lang, page, '          ')}
        </ul>
      </nav>
    </details>
    <nav class="nav-main" aria-label="${label}">
      <ul>
        ${navItems(c, lang, page, '        ')}
      </ul>
    </nav>
    ${languageSwitch(store, c, lang, page)}
  </header>`;
}

function siteFooter(c, lang) {
  return `  <footer class="site-footer">
    <p class="ai-note">${H(c.text('meta.aiNote'))}</p>
    <p class="footer-line"><a href="${pagePath(lang, 'contact')}#privacy">${E(c.text('ui.privacyLink'))}</a> <span>${E(c.text('ui.copyright'))}</span></p>
  </footer>`;
}

function pager(c, lang, page) {
  const label = E(c.text('ui.pagerLabel'));
  if (page === 'home') {
    const startLabel = E(c.text('ui.startLabel'));
    const start = ['education', 'projects']
      .map((p) => `<li><a href="${pagePath(lang, p)}">${E(c.text(`pages.home.startLinks.${p}`))}</a></li>`)
      .join('\n        ');
    return `    <nav class="pager pager-start" aria-label="${startLabel}">\n      <ul>\n        ${start}\n      </ul>\n    </nav>`;
  }
  const i = PAGES.indexOf(page);
  const link = (p, rel, dirKey, cls) => `<a class="${cls}" rel="${rel}" href="${pagePath(lang, p)}"><span class="pager-dir">${E(c.text(dirKey))}</span> <span class="pager-title">${E(c.text(`nav.${p}`))}</span></a>`;
  const parts = [link(PAGES[i - 1], 'prev', 'ui.previous', 'pager-prev')];
  if (PAGES[i + 1]) parts.push(link(PAGES[i + 1], 'next', 'ui.next', 'pager-next'));
  return `    <nav class="pager" aria-label="${label}">\n      ${parts.join('\n      ')}\n    </nav>`;
}

// ---- page bodies (the content of <main>)
const intro = (c, page) => `    <h1>${E(c.text(`pages.${page}.h1`))}</h1>\n    <p class="lead">${H(c.text(`pages.${page}.lead`))}</p>`;

function itemList(items, { links = false } = {}) {
  const rows = items.map((it) => {
    let name = H(it.text('name'));
    if (links && it.has('public') && it.flag('public') && it.has('url') && it.text('url').trim() !== '') {
      name = `<a href="${E(it.text('url'))}" rel="noopener noreferrer">${name}</a>`;
    }
    return `        <div class="item"><dt class="item-name">${name}</dt><dd>${H(it.text('text'))}</dd></div>`;
  });
  return `      <dl class="items">\n${rows.join('\n')}\n      </dl>`;
}

function section(id, heading, inner) {
  return `    <section aria-labelledby="${id}">\n      <h2 id="${id}">${E(heading)}</h2>\n${inner}\n    </section>`;
}

function routeSvg() {
  return readFileSync(join(ROOT, 'src', 'route.svg.html'), 'utf8').trim().split('\n').map((l) => `      ${l}`).join('\n');
}

const BODIES = {
  home(c) {
    const stops = c.each('pages.home.route').map((s) => `        <li><span class="route-label">${E(s.text('label'))}</span> <span class="route-text">${H(s.text('text'))}</span></li>`);
    return `${intro(c, 'home')}
    <p>${E(c.text('pages.home.about'))}</p>
    <section class="wide" aria-labelledby="route-heading">
      <h2 id="route-heading">${E(c.text('pages.home.routeHeading'))}</h2>
      <p class="route-note">${E(c.text('pages.home.routeNote'))}</p>
${routeSvg()}
      <ol class="route">
${stops.join('\n')}
      </ol>
    </section>`;
  },

  education(c) {
    const rows = c.each('pages.education.facts').map((f) => `        <div><dt>${E(f.text('term'))}</dt><dd>${H(f.text('detail'))}</dd></div>`);
    return `${intro(c, 'education')}\n${section('facts-heading', c.text('pages.education.factsHeading'), `      <dl class="facts">\n${rows.join('\n')}\n      </dl>`)}`;
  },

  subjects(c) {
    return `${intro(c, 'subjects')}\n${section('subjects-heading', c.text('pages.subjects.listHeading'), itemList(c.each('pages.subjects.items')))}`;
  },

  interests(c) {
    return [
      intro(c, 'interests'),
      section('hobbies-heading', c.text('pages.interests.hobbiesHeading'), itemList(c.each('pages.interests.hobbies'))),
      section('achievements-heading', c.text('pages.interests.achievementsHeading'), `      <p>${H(c.text('pages.interests.achievementsNone'))}</p>`),
      section('activities-heading', c.text('pages.interests.activitiesHeading'), itemList(c.each('pages.interests.activities'))),
    ].join('\n');
  },

  projects(c) {
    return `${intro(c, 'projects')}\n${section('projects-heading', c.text('pages.projects.listHeading'), itemList(c.each('pages.projects.items'), { links: true }))}`;
  },

  plans(c) {
    return [
      intro(c, 'plans'),
      `    <p class="note">${E(c.text('pages.plans.note'))}</p>`,
      section('study-heading', c.text('pages.plans.studyHeading'), itemList(c.each('pages.plans.studyPlans'))),
      section('career-heading', c.text('pages.plans.careerHeading'), itemList(c.each('pages.plans.careerPlans'))),
    ].join('\n');
  },

  contact(c) {
    const links = c.each('contact.links').map((l) => `        <li><a href="${E(l.text('url'))}" rel="noopener noreferrer">${E(l.text('label'))}</a> <span class="link-note">${E(l.text('note'))}</span></li>`);
    const privacy = c.text('contact.privacyHeading');
    const paragraphs = c.each('contact.privacy').map((p) => `      <p>${E(p.text(''))}</p>`);
    return `${intro(c, 'contact')}
${section('contact-heading', c.text('contact.linksHeading'), `      <ul class="contact-links">\n${links.join('\n')}\n      </ul>`)}
    <section id="privacy" aria-labelledby="privacy-heading">
      <h2 id="privacy-heading">${E(privacy)}</h2>
${paragraphs.join('\n')}
    </section>`;
  },
};

function renderPage(store, lang, page) {
  const c = reader(store[lang]);
  const alternates = [...LANGS.map((l) => [l, pagePath(l, page)]), ['x-default', '/']];
  const headHtml = head({
    title: c.text(`pages.${page}.title`),
    description: c.text(`pages.${page}.description`),
    canonical: pagePath(lang, page),
    alternates,
  });
  const body = `  <a class="skip-link" href="#main">${E(c.text('ui.skipLink'))}</a>
${siteHeader(store, c, lang, page)}
  <main id="main" tabindex="-1">
${BODIES[page](c)}
${pager(c, lang, page)}
  </main>
${siteFooter(c, lang)}`;
  return htmlDocument(lang, headHtml, body);
}

// Language choice at "/" (FR-01): no redirect, nothing stored. Passages are marked with their own lang.
function renderRoot(store) {
  const en = reader(store.en);
  const by = (fn) => LANGS.map((l) => fn(reader(store[l]), l));
  const headHtml = head({
    title: `${en.text('meta.siteName')} — ${by((c) => c.text('meta.langName')).join(' · ')}`,
    description: by((c) => c.text('ui.chooseLanguage')).join(' · '),
    canonical: '/',
    alternates: [...LANGS.map((l) => [l, `/${l}/`]), ['x-default', '/']],
  });
  const heading = by((c, l) => `<span lang="${l}">${E(c.text('ui.chooseLanguage'))}</span>`).join('\n      ');
  const choices = by((c, l) => `<li><a href="/${l}/" lang="${l}" hreflang="${l}">${E(c.text('meta.langName'))}</a> <span class="lang-hint" lang="${l}">${E(c.text('meta.siteTagline'))}</span></li>`).join('\n      ');
  const notes = by((c, l) => `    <p class="ai-note" lang="${l}">${H(c.text('meta.aiNote'))}</p>`).join('\n');
  const body = `  <a class="skip-link" href="#main">${E(en.text('ui.skipLink'))}</a>
  <header class="site-header">
    <p class="site-name">${E(en.text('meta.siteName'))}</p>
  </header>
  <main id="main" tabindex="-1">
    <h1 class="multi">
      ${heading}
    </h1>
    <ul class="lang-choice">
      ${choices}
    </ul>
  </main>
  <footer class="site-footer">
${notes}
  </footer>`;
  return htmlDocument('en', headHtml, body, 'simple');
}

// 404 (FR-12): shows all three languages and links to the three home pages.
function renderNotFound(store) {
  const en = reader(store.en);
  const by = (fn) => LANGS.map((l) => fn(reader(store[l]), l));
  const headHtml = head({
    title: `${by((c) => c.text('notFound.heading')).join(' / ')} — ${en.text('meta.siteName')}`,
    description: by((c) => c.text('ui.chooseLanguage')).join(' · '),
    noindex: true,
  });
  const heading = by((c, l) => `<span lang="${l}">${E(c.text('notFound.heading'))}</span>`).join('\n      ');
  const blocks = by((c, l) => `    <section class="stack" lang="${l}">\n      <p>${E(c.text('notFound.text'))}</p>\n      <p><a href="/${l}/">${E(c.text('notFound.homeLink'))}</a></p>\n    </section>`).join('\n');
  const notes = by((c, l) => `    <p class="ai-note" lang="${l}">${H(c.text('meta.aiNote'))}</p>`).join('\n');
  const body = `  <a class="skip-link" href="#main">${E(en.text('ui.skipLink'))}</a>
  <header class="site-header">
    <a class="site-name" href="/">${E(en.text('meta.siteName'))}</a>
  </header>
  <main id="main" tabindex="-1">
    <h1 class="multi">
      ${heading}
    </h1>
${blocks}
  </main>
  <footer class="site-footer">
${notes}
  </footer>`;
  return htmlDocument('en', headHtml, body, 'simple');
}

function renderAll(store) {
  const files = new Map();   // relative path in dist -> html
  files.set('index.html', renderRoot(store));
  for (const lang of LANGS) {
    for (const page of PAGES) {
      files.set(join(lang, page === 'home' ? '' : page, 'index.html'), renderPage(store, lang, page));
    }
  }
  files.set('404.html', renderNotFound(store));
  return files;
}

// ---------------------------------------------------------------- SiteWriter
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

function writeSite(files) {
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

// ---------------------------------------------------------------- self-check of the output
function verifyOutput(files, fontBytes) {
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

// ---------------------------------------------------------------- main
function main() {
  BASE = siteUrl();
  const store = loadContent();
  const problems = validate(store);
  if (problems.length > 0) {
    throw new BuildError(`Content check failed (${problems.length} problem${problems.length === 1 ? '' : 's'}):\n${problems.map((p) => `  - ${p}`).join('\n')}`);
  }
  const keyCount = store.en.flat.size;
  const { found, total } = placeholders(store);

  if (STRICT && total > 0) {
    const perFile = LANGS.map((l) => `  content/${l}.json: ${found[l].length}`);
    const keys = [...new Set(LANGS.flatMap((l) => found[l]))].map((k) => `    ${k}`);
    throw new BuildError(`--strict: ${total} unresolved [[FACT: ...]] placeholder(s). Nothing was written.\n${perFile.join('\n')}\n  keys (in at least one language):\n${keys.join('\n')}`);
  }

  const files = renderAll(store);
  const { fontBytes } = writeSite(files);
  const { problems: outProblems, heaviest } = verifyOutput(files, fontBytes);
  if (outProblems.length > 0) {
    rmSync(DIST, { recursive: true, force: true });   // F5: never leave a failed dist/ that the deploy script could upload
    throw new BuildError(`Output check failed (${outProblems.length}):\n${outProblems.map((p) => `  - ${p}`).join('\n')}`);
  }

  for (const [rel, html] of files) {
    const name = rel.replace(/\\/g, '/');
    const m = html.match(/<meta name="description" content="([^"]*)"/);
    if (m && [...m[1]].length > 160) console.warn(`warning: ${name}: meta description is ${[...m[1]].length} characters (search engines may cut it at about 160)`);
  }
  console.log(`Content check: OK (3 languages, ${keyCount} keys each, identical key sets, no empty values)`);
  console.log(`Placeholders [[FACT: ...]] still in content: ${total} (${LANGS.map((l) => `${l} ${found[l].length}`).join(', ')})${total ? ' - replace them before publishing; use --strict to make this an error' : ''}`);
  console.log(`Wrote ${files.size} HTML files and assets to dist/${BASE ? ` (absolute URLs use ${BASE})` : ''}`);
  console.log(`Page weight upper bound (largest HTML + CSS + all fonts): ${(heaviest / 1024).toFixed(1)} KB, limit ${PAGE_WEIGHT_LIMIT / 1024} KB`);
}

try {
  main();
} catch (err) {
  if (err instanceof BuildError) {
    console.error(`BUILD FAILED\n${err.message}`);
    process.exit(1);
  }
  throw err;
}
