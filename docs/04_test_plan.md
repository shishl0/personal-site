# 04 — Test plan (T6)

Written before the tests were run. Results are **not** in this file; they are in `docs/06_traceability.md` (generated from the real test run) and in `evidence/`.

## Strategy

| Level | Tool | What it checks |
|---|---|---|
| Content and build | Vitest on `dist/` after `npm run build` | structure, metadata, key parity, placeholders, private patterns, CSP-compatibility, link/asset integrity |
| Real browser | Puppeteer + installed Google Chrome 158 (desktop 1280 × 800, mobile emulation 390 × 844) | navigation, language switching, layout at 5 widths, menu, GitHub contact link, focus, reduced motion, network and storage behaviour, glyph rendering |
| Accessibility | axe-core in the same browser | WCAG 2.x A/AA rules on every page at desktop and mobile size |
| Deployed site | the same browser tests with `BASE_URL=https://…` | HTTPS, redirect, headers, real 404, every URL and asset on the host |
| Manual | a second person on their own device | first-use success, language switching, readability of Kazakh, defects |

Rule: a failing test is recorded with its output, fixed (code or test, with the reason written down), and re-run. A test is never deleted to get green.

## Test cases

| ID | Test | Level | Requirements / AC |
|---|---|---|---|
| T-01 | Build writes exactly 23 HTML files (root, 7 × 3, 404) and the assets; build is deterministic (two builds are byte-identical) | Vitest | FR-02, FR-15 |
| T-02 | `kk`, `ru`, `en` JSON have identical key sets and no empty value; a removed key makes the build fail naming the key | Vitest | AC-18, FR-14, NFR-08 |
| T-03 | No `[[FACT:` placeholder is left in any content file or in `dist/` | Vitest | AC-19, R-02 |
| T-04 | Every page: `<html lang>` equals its folder, UTF-8 declared, non-empty title and description in the right script, titles unique per language, canonical and four hreflang alternates | Vitest | FR-13, AC-05, NFR-08 |
| T-05 | Every page's language selector links to the same path in the other two languages; the current one is `aria-current` and not a link | Vitest | FR-03, AC-03, AC-04 |
| T-06 | Root page: three language links to `/kk/ /ru/ /en/` each with `lang` and `hreflang`, no meta refresh; the site ships **no JavaScript file and no `<script>`** (so no cookie/storage API can exist) | Vitest | FR-01, AC-01, AC-02, NFR-04 |
| T-07 | Privacy detector over `dist/`, `content/` and `docs/`: student-ID shape, 12-digit number, phone-like number (allow-list for years and versions), kk/ru/en street words, grade words, any e-mail address; **positive control**: a fixture with a fake ID and a fake phone must be flagged | Vitest | AC-14, AC-29, NFR-04, E-01 |
| T-08 | CSP compatibility: no inline `<script>`, no inline event handler, no `style=` attribute, no external URL in `src`/`href` of assets | Vitest | NFR-05 |
| T-09 | Every internal `href`/`src` resolves to a file in `dist/`; every page has one `h1`, `main`, `nav` with a label, a skip link as first focusable element | Vitest | NFR-02, DoD "no broken links" |
| T-10 | Page weight: each page loaded in Chrome transfers ≤ 200 KB in ≤ 12 requests; no request leaves the origin | Browser | NFR-06, NFR-04 |
| T-11 | Navigation: from home every other page is reachable in ≤ 2 clicks, same order and labels on every page, `aria-current="page"` on the current link | Browser | AC-06, NFR-03 |
| T-12 | Language switching in the browser on all 21 content pages: URL, `lang`, title and `h1` change to the other language | Browser | AC-03, AC-05 |
| T-13 | Responsive: no horizontal scroll at 320, 390, 768, 1280, 1920 px on every page; at 390 px every link/button in the nav and the language selector is ≥ 44 px tall | Browser | AC-09, AC-10, NFR-01 |
| T-14 | Mobile menu: `<details>` opens, shows 7 links, closes; usable with keyboard (Enter/Space on summary) | Browser | AC-10, D-4 |
| T-15 | Accessibility: axe-core reports 0 violations on all 23 pages at 1280 and 390 px; first Tab stop is the skip link and it moves focus to `main`; focused controls show an outline of ≥ 2 px | Browser + axe | AC-11, AC-12, AC-13, NFR-02 |
| T-16 | Contact page: exactly one GitHub profile link (`https://github.com/shishl0`, `rel="noopener noreferrer"`), privacy statement present in the page language, no `mailto:`, no `<form>`/`<input>`; the only external links on the whole site are GitHub links and links of projects marked public (project-link fixtures: `public:false` → no `<a>`) | Vitest + Browser | AC-14, AC-15, AC-22, FR-10 |
| T-17 | 404: `dist/404.html` shows links to the three home pages and uses root-relative asset paths; on the deployed host `/zzz` and `/ru/education/zzz` return status 404 with this styled page | Vitest + deployed | AC-16, FR-12 |
| T-18 | Reduced motion: with `prefers-reduced-motion: reduce` the route animation is off (computed animation-name none or zero duration) | Browser | NFR-02 |
| T-19 | No cookie and no `localStorage`/`sessionStorage` entry exists after visiting all pages | Browser | AC-02, NFR-04 |
| T-20 | Content edit: change one value in a temporary copy of `content/en.json`, rebuild, and only the English files differ | Vitest | AC-17, NFR-07 |
| T-21 | Glyphs: Kazakh letters Ә Ғ Қ Ң Ө Ұ Ү Һ І are drawn with the site fonts (Chrome reports Onest or Source Serif 4 as the platform font, not a fallback) on `/kk/` pages | Browser | NFR-08, R-04 |
| T-22 | Deployed site: HTTPS certificate valid, `http://` redirects to `https://`, all 23 URLs return 200, security headers present, T-04, T-09, T-12, T-15 and T-21 repeat on the public URL | Browser (deployed) | NFR-05, NFR-10, T8 |
| T-23 | Owner confirmation: `content/owner_confirmation.json` holds the SHA-256 of each content file; a fixture file with a changed hash is rejected (negative path executed) | Vitest | AC-19b, E-03 |
| T-24 | Negative-path fixtures executed by the checker: missing key, empty value, leftover `[[FACT:` placeholder — each must be **reported as a failure** | Vitest | AC-18, AC-19, AC-17 |
| T-25 | Footer: every page names the AI tool and model and says the owner decides the facts, in the page language | Vitest | AC-30, FR-16 |
| T-26 | No hard-coded visible text in templates/build script (every text node of a page is found in the page's content file) and the route list has 4 items with `aria-hidden` SVG | Vitest | AC-24, AC-20, FR-14 |
| T-27 | Every content page has at least one non-empty list item for interests, plans and subjects (6–10 subjects) in every language | Vitest | AC-21, AC-08, AC-06 |
| T-28 | *(added after the code review, F3)* The education page names KBTU, the major and the year 2024 and says the previous school is not published, in all three languages | Vitest | AC-07, FR-05 |
| T-29 | *(added after the code review, F5, F7, F12)* A url that is not https stops the build; a link-like value outside the projects list is not rendered; the build's own output check fails on script, inline style, third-party resource, dangling link, javascript: URL and forbidden elements and leaves no dist/ | Vitest | AC-22, AC-24, NFR-05, AC-25 |
| M-01 | Manual test with another person on their own device (tasks: choose a language, find the university and the major, switch to another language on that page, find how to contact) | Manual | US-01 … US-06 |
| M-02 | Real phone check of layout and menu (if a phone is available) | Manual | NFR-01 |
| M-03 | Second browser (Safari or Firefox) visual check | Manual | NFR-09 |
| M-04 | *(added after the code review, F8)* NFR-02 checklist: keyboard-only pass of one page per template (Tab order, focus visible, skip link, menu opens with Enter and Space), reflow at 320 px / 400 % browser zoom, text enlarged to 200 % without overlap (automated part: T-13), one screen-reader pass per language if a screen reader is available | Manual | NFR-02 |

## Run on the public site (6 Dec 2026) — what the first run found and how the tests were corrected

The thirteen deployed checks (T-22 five, T-04, T-09, T-10, T-12, T-15 two, T-17, T-21) were run against https://bizhans.infinityfreeapp.com with `BASE_URL=… ALLOWED_HOST_COOKIES=__test npx vitest run tests/deployed.test.mjs`. The **first run: 13 tests, 9 passed, 4 failed**. None of the four was a defect of the site's files; each was a wrong assumption of the test about the host or about the browser, and each was corrected **in the test, with the reason below** — no threshold of the site was changed to make a test pass.

| Failed check | What really happened | Correction |
|---|---|---|
| T-22 `http://` redirects to `https://` | the host answers `http://…/` with **307 → https://…/**, then its browser check reloads the page once more as `/?i=1`; the test looked at the redirect chain of that last request, which is empty | the test now records the *first* answer to the `http://` address and requires a 301/302/307/308 with an `https://` Location, and a final address on `https:` (the 307 is also in `evidence/live/headers.txt`) |
| T-22 security headers; T-04 status | on a second visit Chrome revalidates the page, the host answers **304** (no body, no `content-type`), and the test read the 304 as a missing header | deployed pages are opened with the browser's HTTP cache switched off, so every check sees the real 200 answer |
| three navigation timeouts at 30 s | the free host is slow on some requests | the navigation timeout of the test helpers was raised from 30 s to 60 s (no assertion changed) |
| T-10 request count on the Kazakh pages: 14 requests, limit 12 | a visitor's first visit costs **2 requests of the host's own browser check** (the script-only first answer, and `/aes.js`) on top of the site's 12 | the test counts the site's own requests (limit 12, **met exactly on the three Kazakh pages**) and the host's check separately (at most 2 accepted); the raw count of all responses is kept in `evidence/live/requests.txt`. Recorded as deviation D-02 in `docs/01_requirements.md` §8 |

**Second run, after these corrections: 13 tests, 13 passed, 0 failed, 0 skipped** (`evidence/results/deployed-vitest.json`).

Other checks run on the public site (tools in `tools/`, outputs in `evidence/live/` and `evidence/screenshots/`): the response headers and cookies (`live_headers.mjs`), the requests of a first visit (`live_requests.mjs`), a byte-for-byte comparison of every uploaded file with the tagged build (`verify_live.mjs`), 20 screenshots at desktop and phone width (`screenshots.mjs`), and the rebuild of the site from a fresh clone of tag `v1.0` (`evidence/live/recovery.txt`).

## Release v1.1 (visual redesign, same evening)

The full local suite was run again on the redesigned build: **77 tests, 64 passed, 0 failed, 13 skipped**. The first run of it had one failure: T-17 (local) still expected the light page background of v1.0 on the 404 page, which is dark in v1.1. The expectation in `tests/helpers/browser-checks.mjs` was changed to the new night colour `rgb(11, 37, 48)`; the checks that the stylesheet is loaded (at least 10 rules) and that the heading font is Source Serif 4 were not touched, so the test still tells a styled page from an unstyled one. No other assertion was changed. After the upload the 13 deployed checks passed on the first run (13 of 13, `evidence/results/deployed-vitest.json`), and the live checks of `docs/08_deployment.md` §3 were repeated.

## Entry and exit criteria

- Entry: `npm run build` succeeds; all fact placeholders replaced (for the release run).
- Exit: every automated test passes on the release build and on the deployed site; every defect found has a recorded correction; M-01 done or its absence stated.
- Known untestable items are listed in the report's limitations (for example: only one browser engine is automated).
