# 03 — Software design and UML (T3)

Editable sources: `docs/diagrams/*.mmd` (Mermaid) and `docs/diagrams/make_wireframes.py` (SVG wireframes). Rendered images are made from these files only.

## 1. Architecture in one paragraph

The site is a **static website generated at build time**. Text lives in three JSON files (`content/kk.json`, `content/ru.json`, `content/en.json`). One dependency-free Node program (the entry point `scripts/build.mjs` and four modules in `scripts/build/`) validates the three files, fills the page templates from `src/` and writes plain HTML into `dist/`: a language-choice page at `/`, seven pages in each language folder (`/kk/`, `/ru/`, `/en/`) and a `404.html`. `dist/` is uploaded to InfinityFree (File Manager or FTP). The browser needs no server code. **The site ships no JavaScript at all** (change C-03: the first generated version had a 40-line script for a contact e-mail and a copy button; the owner publishes only a GitHub contact, so the script was removed).

![architecture](diagrams/architecture.svg)

## 2. Sitemap

![sitemap](diagrams/sitemap.svg)

Seven pages × three languages + root + 404 = **23 HTML files**. Page slugs are English ASCII in every language (`/kk/education/`), so the language switch is a pure path substitution.

## 3. Navigation and page structure

- **Header / margin column** (desktop): site name, the seven links in a fixed order, the language selector. **Mobile**: name, a "Menu" disclosure (`<details>`, no JavaScript needed), and the language selector, which is always visible, not hidden inside the menu.
- **Landmarks** on each page: `header`, `nav` (with an accessible name in the page language), `main` (target of the skip link), `footer`. One `h1` per page.
- The current page is marked with `aria-current="page"`; the current language with `aria-current="true"`.
- Reading order = visual order. Previous/next links at the end of each content page keep a visitor moving through the seven pages.
- Every link text says where it goes in the page language; no "click here".

## 4. Language-switching mechanism

1. The language is part of the URL (`/ru/…`), so a page is bookmarkable, indexable and shareable in its language.
2. The build script computes, for every page, the three equivalent URLs and renders them in the selector. A selector link carries `hreflang` and `lang` attributes (the label of each language is written in that language).
3. `<link rel="alternate" hreflang="kk|ru|en|x-default">` tags give search engines the same mapping; `x-default` points to `/`.
4. Nothing is stored. No cookie, no `localStorage`; the root page does not redirect by browser language (a visitor with a Russian browser may still want English).
5. A missing key in one language stops the build (Validator), so a language can never be "half translated" in the output.

## 5. Storage approach

| Data | Where | Why |
|---|---|---|
| page text, labels, messages, metadata | `content/<lang>.json` in git | separate from presentation; one file per language; diffable |
| layout, colours, motion | `src/site.css` (design tokens as CSS variables) | one stylesheet, no framework |
| behaviour | none: links, `<details>` and CSS only | nothing to fail, nothing for the CSP to allow |
| generated site | `dist/` (not committed; archived per release) | reproducible from source |
| visitor data | **none** | no forms, no cookies, no analytics |

## 6. Diagrams

### 6.1 Sequence diagram — switching language, and a missing URL

![sequence](diagrams/sequence_language_switch.svg)

### 6.2 Class diagram — build pipeline modules

The four boxes ContentStore, Validator, Renderer and SiteWriter were first drawn in this document and the first AI-generated version kept them as sections of one 554-line file; exchange 07 split them into real modules with byte-identical output (see `docs/ai/07_evaluation.md`). The diagram shows what the code is now.

![class diagram](diagrams/class_build.svg)

## 7. Low-fidelity wireframes

Desktop uses a **dark left column** (night blue, fixed to the window) for name, navigation and language; the reading area is light and its text column is about 68 characters wide. The home page's one memorable element is the **route** in a **dark hero**: layered ridges (inspired by the Alatau ridge above Almaty) under a low sun, and a gold route line that is drawn once when the page loads and passes four waypoints — 2024 (entering KBTU), 2024–2026 (four semesters), now and next. The front ridge is the colour of the reading area, so the hero melts into the page. The previous school is not a waypoint because the owner does not publish it (change C-02). The same four waypoints are a real text list below the hero, so nothing depends on the drawing. On a phone the column becomes a dark header with a "Menu" disclosure. Design v1.1 (change C-13) replaced the all-light layout of v1.0; the wireframes show the v1.1 structure.

| Desktop home | Desktop content page |
|---|---|
| ![](diagrams/wireframe_desktop_home.svg) | ![](diagrams/wireframe_desktop_content.svg) |

| Mobile home | Mobile with the menu open |
|---|---|
| ![](diagrams/wireframe_mobile_home.svg) | ![](diagrams/wireframe_mobile_menu.svg) |

## 8. Visual design tokens

Chosen for this subject (Almaty, KBTU, mountains), not copied from the reference sites.

| Token | Value | Use |
|---|---|---|
| snow | `#F5F8F9` | background of the reading area; text on the dark frame (contrast on night ≈ 14.9:1) |
| night | `#0B2530` | the dark frame: side column, header, home hero, language and 404 pages |
| night-2 | `#123846` | the front ridges drawn behind the footer of the language and 404 pages (snow on it ≈ 11.7:1) |
| spruce | `#10303A` | text and headings on light (contrast on snow ≈ 13.1:1) |
| alatau | `#1F5F7F` | links and focus ring on light (contrast on snow ≈ 6.6:1) |
| steppe | `#E0A526` | the route, the current-page marker and the focus ring **on the dark frame** (7.25:1 on night); on light only as a fill of waypoint markers, never as text: it has only 2.05:1 against snow, so every marker there also has a 3 px night outline (14.9:1) and the meaning is carried by the text list, not by the colour (WCAG 1.4.11) |
| mist | `#A9C3CC` | secondary text on the dark frame (8.6:1 on night, 6.8:1 on night-2) |
| scree | `#4F6168` | secondary text on light (contrast on snow ≈ 6.1:1) |
| tint | `#D6E4E8` | dividers on light, subtle surfaces |
| Headings | **Source Serif 4** SemiBold, self-hosted | Latin + Cyrillic + Kazakh letters verified with fontTools |
| Text and UI | **Onest** Regular/SemiBold, self-hosted | Latin + Cyrillic + Kazakh letters verified with fontTools |
| Type scale | 1.250 (major third), base 1.0625 rem, body line-height 1.6 | |

A font that lacks Kazakh letters was rejected: Unbounded was tested and has none of Ә Ғ Қ Ң Ө Ұ Ү Һ І.

## 9. Design decisions and trade-offs

| ID | Decision | Alternatives considered | Why this one | Trade-off accepted |
|---|---|---|---|---|
| **D-1** | **Generate one static HTML tree per language** from JSON at build time | (a) one page and JavaScript that swaps text; (b) PHP with a language parameter; (c) a static-site generator package | correct `<html lang>`, title and metadata in the HTML each crawler and screen reader receives; works without JavaScript; fastest; nothing to run on free hosting; Node script has no dependencies | 23 files instead of 7; adding a page means touching a template and three JSON files; needs one build step |
| **D-2** | **Language in the URL path, same slugs in all languages, nothing stored** | (a) cookie or `localStorage` preference with auto-redirect; (b) `?lang=` query; (c) translated slugs (`/ru/obrazovanie/`) | switching is a simple path swap that can be tested; links can be shared; no storage means nothing to disclose about privacy | a returning visitor must choose again; slugs are English even in Kazakh pages |
| **D-3** | **No CSS framework and no JavaScript at all** (hand-written CSS with variables) | Bootstrap, Tailwind, Bulma (all allowed by the assignment) | the site is small; page weight under 200 KB; original look (frameworks produce recognisable sites, and the assignment fails similar sites); fewer dependencies to inspect and license | more CSS to write and test by hand; no ready-made components |
| **D-4** | **Mobile menu as `<details>`/`<summary>`** | JavaScript hamburger with `aria-expanded` | works without JavaScript, keyboard operable and announced by screen readers by default; no script to fail | the open/close animation is limited; styling `summary` needs care on Safari |
| **D-5** | **No contact form and no e-mail address: GitHub profile and the issue tracker of the site's repository as the only contact** (changed from "e-mail assembled by script" after the owner's answer) | form with a server script or a form service; e-mail address assembled by script (the first generated version) | a form needs server code, spam protection, validation and storage of other people's data; an e-mail address attracts scrapers and the owner did not want to publish one; GitHub needs no code on the site | a visitor needs a GitHub account to write; messages in issues are public |
| **D-6** | **Self-hosted fonts with unicode-range subsets** | Google Fonts CDN; system fonts only | no third-party request (privacy), reliable Kazakh glyphs on every device, small download (only the needed subset loads) | about 60–100 KB of font data per language; one more licence to ship |
| **D-7** | **A dark frame around a light reading area, and a layered-ridge hero with the gold route** (design v1.1, change C-13; v1.0 was all light with a thin line) | keep the all-light v1.0; a dark colour scheme for the whole site; a photo of the owner (not published: owner decision) | the first look needs one memorable thing and a clear hierarchy; the dark frame gives the Almaty ridge a place to be drawn and keeps long text on a light background where it is easiest to read; steppe gold has high contrast on the dark frame (7.25:1) where it could not be used on light | two focus-ring colours instead of one; the owner asked for a better design and left the details to the assistant; the manual test M-01 was done on v1.0 only, so v1.1 has the automated checks but no human test |

## 10. Reused components and licences

| Component | Used for | Where it runs | Licence | Evidence |
|---|---|---|---|---|
| Onest (Fontsource 5.3.1) | text font | in the visitor's browser | SIL OFL 1.1 | `assets/fonts/LICENSE-Onest-OFL.txt` |
| Source Serif 4 (Fontsource 5.3.1) | heading font | in the visitor's browser | SIL OFL 1.1 | `assets/fonts/LICENSE-SourceSerif4-OFL.txt` |
| Node.js 24 | build script and tests | developer machine | MIT | — |
| Vitest | unit/content tests | developer machine only | MIT | `docs/05_reuse_licences.md` (generated from `package.json` files) |
| puppeteer-core | real-browser tests | developer machine only | Apache-2.0 | same |
| axe-core | accessibility checks | developer machine only | MPL-2.0 | same |
| Mermaid | diagram rendering for the report | developer machine only | MIT | same |
| Google Chrome 158 (installed) | test browser | developer machine | not redistributed | — |

No JavaScript, CSS, icon or image library is shipped to visitors. The runtime output contains only own code and the two OFL fonts.
