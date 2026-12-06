# AGENTS.md — instructions for AI coding agents

This repository is the personal website of Kanat Bizhan (KBTU student), in Kazakh (`kk`), Russian (`ru`) and English (`en`). It is a static site generated from JSON by one Node script. Read `README.md` first, then the documents in `docs/` that concern your task: `01_requirements.md` (what), `03_design.md` (how it looks and is built), `02_content_privacy_ethics.md` (what may be published), `04_test_plan.md` (how it is tested).

## Scope

Allowed to change: `content/*.json` (only when the task says so), `src/*`, `scripts/build.mjs`, `scripts/build/*.mjs`, `tests/**`, `README.md`, `AGENTS.md`, `package.json`.
Do **not** change: anything in `docs/` (owner-controlled documents; propose changes in your answer instead), `assets/fonts/` (fonts and licences), the secrets rules in `.gitignore`, `content/owner_confirmation.json` (only the owner creates it, with `node scripts/confirm_content.mjs --yes`). Never edit `dist/` by hand; it is generated. Never weaken or delete a test to make it pass: fix the site or report the failure.

## Commands

```
npm run build                 # build into dist/, report placeholders, run output checks
npm run build -- --strict     # fail while any [[FACT: ...]] remains (release gate)
npm test                      # build, then the whole Vitest suite (about 2 minutes, needs Google Chrome)
npm run test:report           # same, JSON result in evidence/results/vitest-local.json
BASE_URL=https://... npm run test:deployed    # checks against the public site
node scripts/privacy_scan.mjs dist content docs   # private-detail detector, exit 1 on a finding
```

Node >= 20. **The site has no runtime dependencies and the build scripts (`scripts/build.mjs` and `scripts/build/*.mjs`) may import only `node:fs`, `node:path`, `node:url` and each other.** `devDependencies` are for tests and diagrams only (Vitest, puppeteer-core, axe-core, Mermaid); do not add another dependency unless the owner asks.

## Folder map

`content/<lang>.json` all text; `src/site.css` the only stylesheet; `src/route.svg.html` decorative route drawing; `src/htaccess.txt` becomes `dist/.htaccess`; `scripts/build.mjs` the build entry point (command line, order of the steps); `scripts/build/` its modules `content_store.mjs` (load and read content), `validator.mjs` (content checks, placeholders), `renderer.mjs` (all HTML), `site_writer.mjs` (write `dist/` and check it) and `shared.mjs` (project root, languages, `BuildError`); `scripts/privacy_scan.mjs`, `scripts/confirm_content.mjs` checks used by the tests; `tests/` Vitest tests and helpers; `assets/fonts/` fonts and OFL licences; `docs/` documents; `dist/` output (git-ignored). There is **no JavaScript file** in the site.

## Hard rules

1. **Never invent a fact about the person.** No school, major, year, subject, award, project, hobby, date, city, e-mail, social account or plan. If a fact is needed and was not given, write `[[FACT: short English description of what the owner must supply]]` in the content files. Known facts: name "Kanat Bizhan" (Latin spelling in all three languages until the owner gives Cyrillic spellings), university KBTU (Kazakh-British Technical University, Almaty), major Information Systems, enrolled 2024, the previous school is deliberately not published, interest in ethical hacking, works with 1C, no achievements, plans (finish the degree, learn more about security, build and sell own products), GitHub user `shishl0`, and that the site was built with an AI coding assistant.
2. **Placeholders** are never removed or "improved" by an agent; only the owner's real text replaces them. `npm run build -- --strict` must pass before a release.
3. **CSP: no inline script, no inline style, and no script at all.** The server sends `default-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`. So: no `<script>`, no `<style>`, no `style="..."`, no `onclick=` or other `on*=` attributes, no `javascript:` URLs, no third-party origin of any kind (fonts, scripts, images, analytics, CDN, embeds, iframes). The build fails if the output contains any of these.
4. **No cookies, no `localStorage`/`sessionStorage`, no analytics, no forms, no server code.**
5. **All visible text comes from `content/<lang>.json`**: headings, nav labels, alt and aria text, messages, metadata. No wording in templates or CSS (`content:`). The three files must have identical key sets and no empty values; when you add a key, add it to all three files in the same change.
6. **Do not translate word by word and do not guess.** Write natural Kazakh, Russian and English. If you are unsure of a Kazakh term, use the simplest standard word and tell the owner in your answer. Use the terms of `docs/10_glossary.md`. Keep the Kazakh letters Ә Ғ Қ Ң Ө Ұ Ү Һ І intact (UTF-8 everywhere).
7. **Privacy** (docs/02): never publish or add student ID, IIN, passport, date of birth, home address, phone number, **e-mail address**, messenger handles, grades/GPA, certificates or documents, photos or names of other people, passwords, tokens or keys. No at sign in any content file or output page. The only contact is GitHub: the profile `https://github.com/shishl0` and the issues of the repository of this site.
8. **Projects:** a link is rendered only when `public` is `true` and `url` is a non-empty `https://` address, identical in all languages.
9. **Honesty:** do not claim that a requirement, test or visual check passed unless you ran it and saw the result. If you could not check something (for example the look in a real browser), say so.

## Conventions

- URLs: language prefix, then the same slug in every language: `/kk/`, `/ru/education/`. All internal links and assets are **root-relative** (the site lives at the root of its subdomain). `/` is the language choice (no redirect, nothing stored). `404.html` shows all three languages.
- HTML: semantic HTML5, one `h1` per page, skip link first in `body`, `<html lang>` equal to the page language, `header`, `nav` with `aria-label` from content, `main id="main"`, `footer`. Language selector on every content page: the current language is a `<span aria-current="true">`, the other two are `<a lang hreflang>` to the same page. The current page in the navigation has `aria-current="page"`. Previous/next links use words, never arrows.
- The main navigation is rendered twice on purpose: once inside `<details class="menu">` (phone) and once as `<nav class="nav-main">` (desktop). CSS shows exactly one of them, so tests must look only at the visible one. The language selector is outside the disclosure and always visible.
- CSS: tokens as variables in `:root` (docs/03 section 8), mobile first, breakpoints 40rem, 60rem, 72rem. No framework, no cards, no shadows, no gradients, no `prefers-color-scheme` dark mode (the dark frame — side column, header, home hero, language and 404 pages — is a fixed design, not a theme switch), no all-caps labels, no emoji, no outside icons. Visible focus ring: 3 px solid, offset 2 px; #1F5F7F on the light reading area, steppe gold #E0A526 on the dark frame. Interactive targets at least 44 px on the phone layout. Honour `prefers-reduced-motion`. The route drawing is the only animation (CSS `stroke-dashoffset` and `opacity`, once).
- Output must be deterministic: no timestamps or random values in generated files.
- Page weight: at most 200 KB per page and 12 requests, including fonts. The Kazakh pages already use exactly 12 requests, so a new file or font subset needs a decision from the owner.
- Tests: every test title starts with its plan ID and ends with its acceptance-criterion tags, for example `T-05 language selector links to the same path [AC-03,AC-04]`. `scripts/traceability.mjs` reads these titles.

## How to add things

- **A sentence or text change:** edit the value in all three content files (same key), run `npm run build`, then `npm test`. The owner confirms the changed text again.
- **A list item:** copy an object in the array in all three files at the same index.
- **A new key used by a template:** add it to the three files, then read it in `scripts/build/renderer.mjs` with `c.text('path')` (a missing key stops the build and names the key).
- **A new page:** add its slug to `PAGES` and a function to `BODIES` in `scripts/build/renderer.mjs`, the keys `nav.<slug>` and `pages.<slug>.*` to all three files, and update the requirements with the owner. Do not do this unasked.

## Acceptance criteria (summary of docs/01_requirements.md; every one must stay true)

| AC | Short form |
|---|---|
| AC-01 | `/` links "Қазақша", "Русский", "English" to `/kk/`, `/ru/`, `/en/` |
| AC-02 | `/` does not redirect and the site's own files set no cookie or storage entry |
| AC-03 | the selector on `/ru/education/` leads "English" to `/en/education/` |
| AC-04 | on each of the 21 content pages the current language has `aria-current`, the other two are links |
| AC-05 | the target page has `<html lang>`, title and `h1` in the new language |
| AC-06 | from the home page, the navigation opens all six other pages |
| AC-07 | education names KBTU, the major, the year and says the previous school is not published |
| AC-08 | subjects lists 6-10 subjects, each with a description, no grades |
| AC-09 | no horizontal scrolling at 320, 390, 768, 1280, 1920 px |
| AC-10, 10b | at 390 px the menu shows all seven links, targets at least 44 px; works with no JavaScript |
| AC-11 | first Tab stops on a visible skip link that moves focus to `main` |
| AC-12 | every control shows a visible focus ring |
| AC-13 | axe-core reports 0 violations on every page, desktop and mobile |
| AC-14 | contact shows the GitHub link and a privacy statement; no phone, address, ID or e-mail address |
| AC-15 | the contact link is `https://github.com/shishl0` with `rel="noopener noreferrer"`; no other external links except GitHub and public projects |
| AC-16 | an unknown URL gives status 404 and the custom page with links to `/kk/`, `/ru/`, `/en/` |
| AC-17 | editing a value in `content/en.json` changes only the English pages |
| AC-18 | a key missing in one language fails the build and names the key |
| AC-19, 19b | any `[[FACT: ...]]` fails `--strict`; a content file that differs from the owner's confirmed hash fails T-23 |
| AC-20 | the home page has an `<ol>` of four waypoints; the SVG is `aria-hidden`; no animation under reduced motion |
| AC-21 | interests and plans have at least one item in each language |
| AC-22 | a project with `public: false` has no link; with `true` the link has `rel="noopener noreferrer"` |
| AC-23 | every page has title, description, `lang`, canonical and three hreflang alternates plus `x-default` |
| AC-24 | no visible text is hard-coded outside `content/` |
| AC-25 | a clean `npm run build` gives exactly 23 HTML files and no dangling reference |
| AC-26 | each page is at most 200 KB and 12 requests, cold cache |
| AC-27 | on the deployed URL `http://` redirects to `https://`; CSP and `X-Content-Type-Options` are present |
| AC-28 | all 23 pages: no request leaves the origin, no cookie, empty storage |
| AC-29 | the privacy detector finds nothing in `dist/`, `content/`, `docs/`, and flags its own test fixture |
| AC-30 | every footer names the AI tool and model and says that facts and decisions are the owner's |

Non-functional targets worth remembering: WCAG 2.2 AA, contrast at least 4.5:1, no third-party requests, HTTPS only, every page reachable in at most two clicks from home, text lines at most 75 characters.

## Before you finish a change

1. `npm run build` passes (and `npm run build -- --strict`), then `npm test`. Report the summary lines you saw. T-23 is red until the owner has confirmed the texts; that is expected and must be reported, not hidden.
2. Re-read the generated HTML of at least one page per language: one `h1`, correct `lang`, selector links, no script or inline style, assets exist.
3. Report what you ran and its output, what you assumed, anything you could not verify, and your doubts about Kazakh or Russian wording.
