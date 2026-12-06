# AGENTS.md — instructions for AI coding agents

This repository is the personal website of Kanat Bizhan (KBTU student), in Kazakh (`kk`), Russian (`ru`) and English (`en`). It is a static site generated from JSON by one Node script. Read `README.md` first, then the documents in `docs/` that concern your task: `01_requirements.md` (what), `03_design.md` (how it looks and is built), `02_content_privacy_ethics.md` (what may be published).

## Scope

Allowed to change: `content/*.json`, `src/*`, `scripts/build.mjs`, `README.md`, `AGENTS.md`, `package.json`.
Do **not** change: anything in `docs/` (owner-controlled documents; propose changes in your answer instead), `assets/fonts/` (fonts and licences), `.gitignore` secrets rules. Never edit `dist/` by hand; it is generated.

## Commands

```
npm run build                 # build into dist/, report placeholders, run output checks
npm run build -- --strict     # fail while any [[FACT: ...]] remains (release gate)
npm test                      # planned (Vitest + puppeteer-core + axe-core); not available yet
```

Node >= 20. **Do not add dependencies** (no `dependencies`; `devDependencies` only for tests, and only when the owner asks). Do not run a package manager unless the owner asked for test tooling. The build script may import only `node:fs`, `node:path` and `node:url`.

## Folder map

`content/<lang>.json` all text; `src/site.css` the only stylesheet; `src/app.js` contact address and copy button (about 40 lines, hard limit 60); `src/route.svg.html` decorative route drawing; `src/htaccess.txt` becomes `dist/.htaccess`; `scripts/build.mjs` build; `assets/fonts/` fonts + OFL licences; `dist/` output (git-ignored).

## Hard rules

1. **Never invent a fact about the person.** No school, major, year, subject, award, project, hobby, date, city, e-mail, social account or plan. If a fact is needed and was not given, write `[[FACT: short English description of what the owner must supply]]` in the content files. Known facts: name "Kanat Bizhan" (use this spelling in all three languages until the owner confirms Cyrillic spellings), university KBTU (Kazakh-British Technical University, Almaty), and that the site was built with an AI coding assistant.
2. **Placeholders** are never removed or "improved" by an agent; only the owner's real text replaces them. `npm run build -- --strict` must pass before a release.
3. **CSP: no inline script, no inline style.** The server sends `default-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`. So: no `<script>` without `src`, no `<style>`, no `style="..."`, no `onclick=` or other `on*=` attributes, no `javascript:` URLs, no third-party origin of any kind (fonts, scripts, images, analytics, CDN, embeds, iframes). The build fails if the output contains any of these.
4. **No cookies, no `localStorage`/`sessionStorage`, no analytics, no forms, no server code, no network requests from `app.js`.**
5. **All visible text comes from `content/<lang>.json`**: headings, nav labels, button labels, alt and aria text, status messages, metadata. No wording in templates, CSS (`content:`) or JS. The three files must have identical key sets and no empty values; when you add a key, add it to all three files in the same change.
6. **Do not translate word by word and do not guess.** Write natural Kazakh, Russian and English. If you are unsure of a Kazakh term, use the simplest standard word and tell the owner in your answer. The owner and an independent pass review the translations (docs/02 E-4). Keep the Kazakh letters Ә Ғ Қ Ң Ө Ұ Ү Һ І intact (UTF-8 everywhere).
7. **Privacy** (docs/02): never publish or add student ID, IIN, passport, date of birth, home address, phone number, messenger handles, grades/GPA, certificates or documents, photos or names of other people, passwords, tokens or keys. The e-mail address is stored as two parts (`contact.emailUser`, `contact.emailDomain`), is shown as `user (at) domain` and is assembled only by `src/app.js`; no ready `mailto:` in the HTML and no at sign in any content file or output page.
8. **Projects:** a link is rendered only when `public` is `true` and `url` is a non-empty `https://` address, identical in all languages.
9. **Honesty:** do not claim that a requirement, test or visual check passed unless you ran it and saw the result. If you could not check something (for example the look in a real browser), say so.

## Conventions

- URLs: language prefix, then the same slug in every language: `/kk/`, `/ru/education/`. All internal links and assets are **root-relative** (the site lives at the root of its subdomain). `/` is the language choice (no redirect, nothing stored). `404.html` shows all three languages.
- HTML: semantic HTML5, one `h1` per page, skip link first in `body`, `<html lang>` equal to the page language, `header`, `nav` with `aria-label` from content, `main id="main"`, `footer`. Language selector on every content page: the current language is a `<span aria-current="true">`, the other two are `<a lang hreflang>` to the same page. The current page in the navigation has `aria-current="page"`. Previous/next links use words, never arrows.
- The main navigation is rendered twice on purpose: once inside `<details class="menu">` (phone) and once as `<nav class="nav-main">` (desktop). CSS shows exactly one of them, so tests must look only at the visible one. The language selector is outside the disclosure and always visible.
- CSS: tokens as variables in `:root` (docs/03 section 8), mobile first, one breakpoint set (40rem, 60rem, 72rem). No framework, no cards, no shadows, no gradients, no dark mode, no all-caps labels, no emoji, no outside icons. Visible focus ring: 3 px solid #1F5F7F, offset 2 px. Interactive targets at least 44 px on the phone layout. Honour `prefers-reduced-motion`. The route drawing is the only animation (CSS `stroke-dashoffset` and `opacity`, once).
- JS: `src/app.js` only does the contact address and the copy button; announcements go to the `aria-live="polite"` element and their text comes from `data-` attributes written by the build.
- Output must be deterministic: no timestamps or random values in generated files.
- Page weight: at most 200 KB per page and 12 requests, including fonts.

## How to add things

- **A sentence or text change:** edit the value in all three content files (same key), run `npm run build`.
- **A list item:** copy an object in the array in all three files at the same index.
- **A new key used by a template:** add it to the three files, then read it in `scripts/build.mjs` with `c.text('path')` (a missing key stops the build and names the key).
- **A new page:** add its slug to `PAGES` and a function to `BODIES` in `scripts/build.mjs`, the keys `nav.<slug>` and `pages.<slug>.*` to all three files, and update the requirements with the owner. Do not do this unasked.

## Acceptance criteria (summary of docs/01_requirements.md; every one must stay true)

| AC | Short form |
|---|---|
| AC-01 | `/` links "Қазақша", "Русский", "English" to `/kk/`, `/ru/`, `/en/` |
| AC-02 | `/` does not redirect and sets no cookie or storage entry |
| AC-03 | the selector on `/ru/education/` leads "English" to `/en/education/` (same page, other language) |
| AC-04 | on each of the 21 pages the current language has `aria-current`, the other two are links |
| AC-05 | the target page has `<html lang>` and title in the new language |
| AC-06 | from the home page, the navigation opens all six other pages |
| AC-07 | education names KBTU, the major and the previous school |
| AC-08 | subjects lists 6-10 subjects, each with a description, no grades |
| AC-09 | no horizontal scrolling at 390 px (and 320, 768, 1280, 1920) |
| AC-10 | at 390 px the menu button shows all seven links, each at least 44 px tall |
| AC-11 | first Tab stops on a visible skip link that moves focus to `main` |
| AC-12 | every control shows a visible focus ring |
| AC-13 | axe-core reports 0 violations on every page, desktop and mobile |
| AC-14 | contact shows one e-mail address and a privacy statement; no phone, street address or ID |
| AC-15 | "copy address" copies and announces success in the page language; on failure a message says to select the text |
| AC-16 | an unknown URL shows the custom 404 page with links to `/kk/`, `/ru/`, `/en/` |
| AC-17 | editing a value in `content/en.json` changes only the English pages |
| AC-18 | a key missing in one language fails the build/test and names the key |
| AC-19 | any `[[FACT: ...]]` left in a content file fails `--strict` / the planned test |

Non-functional targets worth remembering: WCAG 2.2 AA, contrast at least 4.5:1, no third-party requests, HTTPS only, every page reachable in at most two clicks from home, text lines at most 75 characters.

## Before you finish a change

1. `npm run build` passes (and `npm run build -- --strict` if no placeholders should remain).
2. Re-read the generated HTML of at least one page per language: one `h1`, correct `lang`, selector links, no inline script/style, assets exist.
3. Report what you ran and its output, what you assumed, anything you could not verify, and your doubts about Kazakh or Russian wording.
