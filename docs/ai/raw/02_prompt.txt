You are the implementation assistant for a small personal website. Work only inside the directory /private/tmp/claude-501/s/262362088163/scratchpad/gen1 (a copy of the project repository). Do not read or write anything outside it, do not use the network, do not run `npm install` or any package manager, and do not run git. You may run `node` to check your own build script.

## Goal
Generate the FIRST working version of the website described in the documents already in the repository. Read these files first, in this order, and follow them:
1. docs/01_requirements.md  (FR-01…FR-15, NFR-01…NFR-10, user stories and acceptance criteria AC-01…AC-19)
2. docs/03_design.md        (architecture, sitemap, navigation, language switching, design tokens, decisions D-1…D-6)
3. docs/02_content_privacy_ethics.md (what may and may not be published)
4. docs/diagrams/*.mmd and the four wireframe SVGs.
Do not edit anything under docs/ or assets/fonts/.

## Repository map you must produce (create exactly these paths; add nothing else except where stated)
- package.json            ("type": "module"; scripts: "build": "node scripts/build.mjs"; NO dependencies at all; devDependencies stay empty, the owner adds test tools later)
- README.md               (what it is, commands, structure, how to edit content, how to deploy by uploading dist/, licences)
- AGENTS.md               (instructions for AI agents: scope, commands, conventions, acceptance criteria, forbidden things)
- scripts/build.mjs       (Node ≥ 20, no imports except node:fs, node:path, node:url; validates content, renders, writes dist/)
- content/kk.json, content/ru.json, content/en.json  (all text of the site, identical key structure)
- src/site.css            (single stylesheet, CSS variables for the tokens in docs/03_design.md §8, @font-face for the fonts in assets/fonts, mobile-first)
- src/app.js              (≤ 60 lines, no dependencies: assemble the contact address and the "copy address" button; nothing else)
- src/route.svg.html or inline SVG produced by build.mjs (the ridge-line "route" of the home page; decorative, aria-hidden)
- src/htaccess.txt        (copied to dist/.htaccess: HTTPS redirect, ErrorDocument 404, Content-Security-Policy "default-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'", X-Content-Type-Options nosniff, Referrer-Policy no-referrer, Permissions-Policy denying camera/microphone/geolocation, cache headers for assets)
The build must copy assets/fonts/*.woff2 and the licence files to dist/assets/fonts/, src/site.css to dist/assets/site.css, src/app.js to dist/assets/app.js, and write the 23 HTML files from the sitemap (root /, 7 pages × 3 languages, 404.html).

## Hard constraints
- No runtime dependency, no CDN, no external font, no analytics, no inline `<script>`, no inline event handlers, no `style=` attributes (CSP forbids them), no cookies, no localStorage.
- Semantic HTML5: header, nav (with aria-label from the content file), main id="main", footer; one h1 per page; skip link as the first focusable element; `<html lang>` equals the page language; `<meta charset="utf-8">`; viewport meta; canonical link; hreflang alternates kk, ru, en and x-default (→ "/") on every page; `<title>` and meta description per page and per language.
- Language selector on every page: three links "Қазақша", "Русский", "English" (each label with its own lang= attribute and hreflang=), to the SAME page in the other language; the current one is not a link and has aria-current="true". Paths are root-relative (`/kk/education/`) because the site will live at the root of a subdomain.
- Navigation: the seven pages in fixed order home, education, subjects, interests, projects, plans, contact; current page has aria-current="page". Mobile: a `<details>`/`<summary>` disclosure (D-4), the language selector stays visible outside it.
- All visible text comes from content/<lang>.json — no text in templates, including nav labels, button labels, alt/aria text, status messages ("copied", "could not copy: select the text") and metadata. The build must FAIL (non-zero exit, clear message naming the key) if the three files do not have identical key sets, or any value is empty.
- Contact (FR-10, FR-11, D-5): the e-mail address is stored in the content as two parts ("user" and "domain"); the HTML contains the text `user (at) domain` in a `<span data-email data-user=… data-domain=…>`; app.js replaces it with a `mailto:` link and adds a "copy address" `<button>` whose result is announced in an `aria-live="polite"` element in the page language (texts come from data- attributes written by the build). Without JavaScript the `(at)` text stays readable.
- Facts: the owner has NOT yet given any personal facts. DO NOT INVENT any fact about the person (no school names, subjects, awards, projects, hobbies, dates, city, e-mail). Wherever a personal fact is needed, write a placeholder of the exact form `[[FACT: short description of what the owner must supply]]` (in the content files, in the language of the file; use English descriptions). The only facts you may use: the person's name is "Kanat Bizhan" (Кәнат Бижан is NOT confirmed — use "Kanat Bizhan" in all three languages for now), the university is KBTU (Kazakh-British Technical University, Almaty), and the site was built with an AI coding assistant. Everything that is NOT a personal fact (navigation, buttons, headings of the pages, explanations of what each page contains, the privacy statement from docs/02 §6, the 404 text, the footer note about AI use) you must write fully, in correct and natural Kazakh, Russian and English. Do not machine-translate word by word; if you are unsure of a Kazakh term, choose the simplest standard word and list your doubts in a final section "TRANSLATION DOUBTS" of your report.
- Home page route: four waypoints (school, KBTU, now, next) as an ordered list `<ol class="route">` in the content, each with a short label (UI text) and a text (placeholder). A decorative inline SVG ridge line sits above the list, drawn once on page load with a CSS `stroke-dashoffset` animation (≈1.6 s), disabled under `prefers-reduced-motion: reduce`. The four markers have fill #E0A526 and a 2 px #10303A outline.
- Visual design: follow docs/03_design.md §7–§8 exactly (left margin column on desktop ≥ 60rem, single column on mobile, content column ≤ 68ch, palette tokens, Source Serif 4 600 for headings, Onest 400/600 for text, type scale 1.25 with base 1.0625rem, line-height 1.6). Visible focus ring (3 px solid #1F5F7F with 2 px offset). Targets ≥ 44 px on mobile. No cards, no drop shadows, no gradients, no dark mode, no all-caps labels, no icons from outside, no emoji. Do not use `→` in link text; previous/next links use words.
- Each page transfers ≤ 200 KB including fonts; use `font-display: swap` and the unicode-range subsets (latin, cyrillic, cyrillic-ext) with these exact ranges:
  latin U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD
  cyrillic U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116
  cyrillic-ext U+0460-052F,U+1C80-1C8A,U+20B4,U+2DE0-2DFF,U+A640-A69F,U+FE2E-FE2F
  Font file names: onest-<subset>-400-normal.woff2, onest-<subset>-600-normal.woff2, source-serif-4-<subset>-600-normal.woff2.
- Output of the build is deterministic (no timestamps in HTML).

## Content schema (you design the exact keys, but keep this shape)
`meta` (lang, langName, siteName, siteTagline, aiNote), `ui` (all shared labels and messages), `nav` (7 labels), `pages` (one object per page with `title`, `description`, `h1`, `lead`, and the blocks that page needs), `contact` (email user/domain placeholders, privacy statement), `notFound`. Lists of items (subjects, achievements, projects, activities) are arrays; each project has `name`, `text`, `public` (boolean) and optional `url`; a link is rendered only if `public` is true and `url` is non-empty. For the placeholder state give each list ONE example item containing a placeholder so that the layout can be seen.

## Definition of done for this first version
1. `node scripts/build.mjs` runs without error and writes 23 HTML files into dist/ (the fact placeholders are allowed to be present at this stage; add a `--strict` flag that makes the build fail when any `[[FACT:` remains, and print how many remain in the normal mode).
2. A deliberately removed key in one language makes the build fail with a clear message (check this yourself with a temporary copy; do not leave the broken file behind).
3. Open no browser; you cannot test visually. Instead re-read your generated HTML for: one h1, lang attribute, links to the other languages, no inline script/style, all asset paths exist in dist/.
4. README.md and AGENTS.md describe: commands (`npm run build`, planned `npm test`), folder map, how to add a sentence, the placeholder rule, the CSP rule (no inline script/style), the privacy rules from docs/02, and the acceptance criteria summary.

## Report format (your final message)
Return (a) the list of files you created with line counts, (b) the exact commands you ran and their output, (c) assumptions you made, (d) "TRANSLATION DOUBTS", (e) anything in the requirements that you could not satisfy and why. Do not claim a requirement is met unless you checked it with a command or by reading the output.
