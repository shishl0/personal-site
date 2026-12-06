// scripts/build/renderer.mjs — Renderer: turns the checked content into the HTML text of every page.
// Exports: renderAll(store, base) -> Map of path inside dist/ -> HTML (the root page, 7 pages x 3 languages, 404.html).
// base is '' or the origin from SITE_URL, put in front of canonical and hreflang links. All wording comes from the content.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { reader } from './content_store.mjs';
import { LANGS, ROOT } from './shared.mjs';

const PAGES = ['home', 'education', 'subjects', 'interests', 'projects', 'plans', 'contact'];   // fixed navigation order

const ASSET_CSS = '/assets/site.css';          // the two files that site_writer.mjs writes to dist/assets/
const ASSET_ICON = '/assets/favicon.svg';

// ---- escaping and paths
const E = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
// Body text: escaped, and an unresolved placeholder is wrapped in <mark class="fact"> so that it is easy to see.
const H = (s) => E(s).replace(/\[\[FACT:.*?\]\]/g, (m) => `<mark class="fact">${m}</mark>`);

const pagePath = (lang, page) => `/${lang}/${page === 'home' ? '' : `${page}/`}`;

function head({ base, title, description, canonical, alternates, noindex }) {
  const lines = [
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${E(title)}</title>`,
    `<meta name="description" content="${E(description)}">`,
  ];
  if (noindex) lines.push('<meta name="robots" content="noindex">');
  if (canonical) lines.push(`<link rel="canonical" href="${E(base + canonical)}">`);
  for (const [hreflang, path] of alternates || []) lines.push(`<link rel="alternate" hreflang="${hreflang}" href="${E(base + path)}">`);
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
    return `    <div class="hero">
      <div class="hero-text">
${intro(c, 'home').replace(/^ {4}/gm, '        ')}
        <p class="about">${E(c.text('pages.home.about'))}</p>
      </div>
${routeSvg().replace(/^ {6}/gm, '        ')}
    </div>
    <section class="wide" aria-labelledby="route-heading">
      <h2 id="route-heading">${E(c.text('pages.home.routeHeading'))}</h2>
      <p class="route-note">${E(c.text('pages.home.routeNote'))}</p>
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

function renderPage(store, lang, page, base) {
  const c = reader(store[lang]);
  const alternates = [...LANGS.map((l) => [l, pagePath(l, page)]), ['x-default', '/']];
  const headHtml = head({
    base,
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
function renderRoot(store, base) {
  const en = reader(store.en);
  const by = (fn) => LANGS.map((l) => fn(reader(store[l]), l));
  const headHtml = head({
    base,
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
function renderNotFound(store, base) {
  const en = reader(store.en);
  const by = (fn) => LANGS.map((l) => fn(reader(store[l]), l));
  const headHtml = head({
    base,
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

export function renderAll(store, base) {
  const files = new Map();   // relative path in dist -> html
  files.set('index.html', renderRoot(store, base));
  for (const lang of LANGS) {
    for (const page of PAGES) {
      files.set(join(lang, page === 'home' ? '' : page, 'index.html'), renderPage(store, lang, page, base));
    }
  }
  files.set('404.html', renderNotFound(store, base));
  return files;
}
