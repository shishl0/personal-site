# 01 — Requirements baseline and Agile plan (T1)

Project: personal website of Kanat Bizhan (KBTU student) in Kazakh, Russian and English.

**Version 1.1, 6 December 2026.** Version 1.0 (the baseline written before any code, git tag `requirements-v1.0`) was changed once, before the release, for two reasons: (a) the owner answered the questions about his facts and decisions, (b) an AI reviewer criticised v1.0 and each finding was checked (see `docs/ai/` exchange 01). Every change is listed in section 9 with its reason, so v1.0 → v1.1 is traceable. The first code was generated from v1.0.

## 1. Purpose, audience, goals

| | |
|---|---|
| **Purpose** | One small, truthful public page set that says who the student is academically: education, completed subjects, interests, achievements, activities, projects and plans. |
| **Target audiences** | (A) a teacher or teaching assistant who checks the TSIS #01 submission; (B) a classmate, employer or exchange-programme reader who wants a quick, honest profile; (C) a visitor using a phone, a keyboard only, or a screen reader. |
| **User goals** | pick a language at once; see the person's education, subjects and projects in under a minute; reach the same page in another language without getting lost; contact the owner without a phone number, address or ID being exposed. |
| **Owner goals** | publish truthful content that is comfortable to make public; keep the site free, small and easy to edit; have verifiable engineering evidence (requirements → design → code → tests → review → deployment). |

## 2. Scope, constraints, exclusions, risks

**In scope.** Static website with a language-choice page, seven content pages in each of three languages, a custom 404 page, one contact method and a privacy statement; a build script that turns JSON content into HTML; automated and manual tests; deployment to InfinityFree under a free subdomain with HTTPS.

**Constraints (from the assignment and the owner).**
- Languages: Kazakh (`kk`, the owner's native language), Russian (`ru`), English (`en`); desktop and mobile.
- Free hosting only (InfinityFree + free subdomain). Nothing may be bought: no domain, no paid hosting, no paid AI subscription.
- Original design and text; the site must not be similar to other students' sites.
- Truthful content only; no private identifiers (student ID, IIN, passport), no home address, no phone number, no grades, no documents.
- Deadline: 6 December 2026, 23:59:59.
- One person, one day: the plan must be small.

**Out of scope (exclusions).** Login and accounts (no private area is needed, so no cosmetic login is built); a blog; a content-management system; a database; server code (PHP); contact form; comments; analytics; web fonts, scripts or images from third parties; any photograph; a custom domain; extra languages — only as a possible later improvement.

**Risks (register shared with `docs/02`; the ethics register uses IDs E-01 … E-08 and each overlaps one of these).**

| ID | Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| R-01 (≡ E-04) | AI-generated or machine-translated Kazakh/Russian text is wrong, stiff or biased | high | high (incomplete requirement) | a second AI pass with a different prompt, **plus** the owner's reading of the kk/ru text; one glossary; unverifiable text is removed rather than shipped |
| R-02 (≡ E-03) | The generator invents facts (awards, subjects, projects) | medium | high (false claims) | all personal facts come only from the owner; unknown facts stay `[[FACT: …]]` and a test fails while any remains; a second test fails when a content file differs from the version the owner confirmed (AC-19b) |
| R-03 (≡ E-01) | Oversharing (documents, phone, address, grades, ID) | medium | high | every personal detail is classified public / private / omitted before it enters `content/`; a detector test scans `dist/`, `content/`, `docs/` with a positive control (AC-29) |
| R-04 | Kazakh letters (Ә Ғ Қ Ң Ө Ұ Ү Һ І) show as boxes or in a fallback font | medium | medium | fonts were chosen after a glyph test; checked in Chrome (platform font report) and on the deployed site |
| R-05 | Free-hosting limits: anti-bot page and cookie, access logs, `.htaccess` restrictions, downtime | medium | medium | static files only; the real deployment is tested in a real browser; every deviation from the site's own promises is recorded as `D-nn` and disclosed in the privacy statement (see §8) |
| R-06 | Generated code brings unused dependencies, inline scripts, secrets | medium | medium | zero runtime dependencies; code inspection; CSP without inline code; secret scan including git history |
| R-07 | Time: deadline is the same day as the baseline | high | high | small scope; iteration 1 delivers a complete, plain, trilingual site; polish only in iteration 2 |
| R-08 (new) | The documents themselves leak a private identifier (found by the review: the student number was written in `docs/02`) | medium | high | fixed before any push, local history rewritten; the detector scans `docs/` too |

## 3. Functional requirements

| ID | Requirement | Priority |
|---|---|---|
| FR-01 | The root page `/` lets the visitor choose Қазақша, Русский or English. Each name is written in its own language. No automatic redirect and no stored preference. | Must |
| FR-02 | Each language has the same seven pages under `/kk/`, `/ru/`, `/en/`: home, education, subjects, interests, projects, plans, contact. The path after the language prefix is identical in all three languages (21 content pages + root = 22 pages, plus `404.html` = 23 HTML files). | Must |
| FR-03 | Every page shows a language selector with the other two languages. A link leads to **the same page** in that language. The current language is marked. | Must |
| FR-04 | The home page has a short introduction and the "route" — the visitor's path drawn as a mountain ridge line and also written as a plain list of four waypoints. | Must |
| FR-05 | The education page names KBTU, the major (Information Systems) and the year of enrolment (2024). The previous high school is **not published by the owner's decision**; the page says so in one sentence (change C-02). | Must |
| FR-06 | The subjects page lists 6–10 completed subjects with an accurate one-sentence description each and **no grades**. Failed subjects are not listed as completed. | Must |
| FR-07 | The interests page lists hobbies, achievements and extracurricular activities; where there is no achievement it says so instead of inventing one. | Must |
| FR-08 | The projects page shows projects or evidence of skills. A link is rendered only when the content marks it `public: true`; otherwise only text is shown. | Must |
| FR-09 | The plans page states future study and career plans. | Must |
| FR-10 | The contact page offers exactly one contact method — the owner's public GitHub profile and the issue tracker of this site's repository — and a short privacy statement saying what is published, what is not, what the free host may record, and that the site's own pages set no cookies and have no analytics (change C-03). No e-mail address, phone number or form. | Must |
| FR-11 | ~~Copy-address button~~ **Withdrawn** (C-03): the owner publishes no e-mail address, so there is nothing to copy; no JavaScript is needed anywhere on the site. | — |
| FR-12 | A custom 404 page exists, shows all three languages and links to the three home pages; it uses root-relative asset paths so it is styled at any nesting depth. | Should |
| FR-13 | Every page has a title and description in its own language, `<html lang>` equal to the language, UTF-8, a canonical URL and `hreflang` alternates (including `x-default`). | Must |
| FR-14 | All visible text, alt text, labels and metadata come from `content/<lang>.json`; no visible text is hard-coded in templates. | Must |
| FR-15 | A single command builds the whole site into `dist/`; the output is plain static files that can be uploaded by File Manager or FTP. | Must |
| FR-16 (new, C-06) | Every page footer states that the site was built with an AI coding assistant (tool and model) and that facts and decisions are the owner's. | Must |

## 4. Non-functional requirements

| ID | Quality | Requirement (measurable) | Verified by |
|---|---|---|---|
| NFR-01 | Responsiveness | No horizontal scrolling and no clipped content at 320, 390, 768, 1280 and 1920 px on every page; navigation, buttons and the language selector are at least 44 × 44 CSS px at 390 px (inline text links in running text excepted). | T-13 |
| NFR-02 | Accessibility | Target WCAG 2.2 AA. axe-core reports 0 violations on every page at desktop and mobile size; text contrast ≥ 4.5:1; skip link, landmarks, one `h1`, full keyboard operation, visible focus (outline ≥ 2 px, ≥ 3:1), `prefers-reduced-motion` respected, meaningful alt text. axe finds only part of the problems, so a manual checklist is also recorded: keyboard-only pass per template, reflow at 320 px / 400 % zoom, language of parts marked with `lang` (proper names such as product and project names are exempt under WCAG 3.1.2 and are not marked). | T-15, T-18, M-checklist |
| NFR-03 | Usability | In a recorded test with at least one person other than the owner, each of four tasks ("find the major", "switch to Kazakh", "find how to contact", "find a project") takes ≤ 60 s with ≤ 1 wrong click; text blocks have a computed `max-width` ≤ 75 ch; the navigation has the same order and names on every page. | M-01, T-11 |
| NFR-04 | Privacy | The site's own files set no cookies, use no storage and make no third-party requests (checked on the local build and on the deployed URL with the browser's network log and `document.cookie`). Anything the host adds (security-check page, cookie, logs) is recorded as `D-nn` and disclosed in the privacy statement. No phone, address, ID, grades or documents anywhere in the output. | T-07, T-10, T-19, T-22 |
| NFR-05 | Security | `http://` redirects to `https://` (`curl -I` on the deployed URL); Content-Security-Policy delivered as an HTTP header via `.htaccess` (if the host refuses it, as `<meta http-equiv>` and the weakness recorded); no inline script/style, no script file at all; no forms and no server code; no secrets in the repository or its history; no runtime dependencies. | T-08, T-22, secret scan |
| NFR-06 | Performance | Measured in Chrome with a cold cache (local build, then the deployed URL): each page transfers ≤ 200 KB (encoded bytes, all resources) in ≤ 12 requests. If the measurement disagrees the budget is renegotiated in the change log, not silently ignored. Animation uses only CSS and runs once. | T-10 |
| NFR-07 | Maintainability | Content (JSON) is separate from templates and CSS; a new paragraph is added by editing JSON only; build script has no dependencies; tests run with one command; README and AGENTS.md describe commands and conventions. | T-20, review |
| NFR-08 | Internationalisation | The three JSON files have identical key sets; no empty or untranslated value; correct `lang` on `<html>` and on any passage in another language; every shipped font face contains the 18 Kazakh letters (cmap check recorded in `evidence/`) and Chrome reports a site font, not a fallback, for them. | T-02, T-04, T-21 |
| NFR-09 | Compatibility | Chrome 158 (automated, version recorded); Safari, Firefox and a real phone are manual checks that are either performed and recorded or written down as "not tested" — never claimed. Navigation and all content work with JavaScript off (the site has none). | T-10 … T-15, M-02, M-03 |
| NFR-10 | Dependability | Source is kept in a git repository with a remote copy and a release archive; a missing URL ends on the custom 404 page, not on a blank page (also at nested missing paths). | T-17, T-22 |

## 5. User stories with Given / When / Then

| ID | Story | Acceptance criteria |
|---|---|---|
| **US-01** | As a visitor I want to choose my language first, so that I read the site in the language I understand. | **AC-01** Given I open `/`, When the page loads, Then I see links "Қазақша", "Русский", "English", each with its own `lang` and `hreflang` attributes, leading to `/kk/`, `/ru/`, `/en/`. <br> **AC-02** Given I open `/`, When I do nothing, Then I am not redirected and no cookie or storage entry is created by the site's own files (on the deployed URL all `Set-Cookie` headers and `document.cookie` are recorded and any host-added cookie is listed as a deviation). |
| **US-02** | As a visitor reading one page I want to switch language without losing my place, so that I can compare or read in another language. | **AC-03** Given I am on `/ru/education/`, When I choose "English", Then I arrive at `/en/education/`. <br> **AC-04** Given any of the 21 content pages, When I look at the language selector, Then the current language is marked (`aria-current`) and the other two are links. <br> **AC-05** Given I switch language, When the new page opens, Then its `<html lang>`, title and `h1` are in the new language. |
| **US-03** | As a teacher or employer I want to see education, subjects and projects quickly, so that I can judge the person's background. | **AC-06** Given I am on the home page, When I use the main navigation, Then I can open education, subjects, interests, projects, plans and contact. <br> **AC-07** Given I open the education page, When it loads, Then it names KBTU, the major and the enrolment year, and states that the previous school is not published. <br> **AC-08** Given I open the subjects page, When it loads, Then 6–10 subjects are listed with a description and no grades. |
| **US-04** | As a mobile visitor I want a navigation that fits the screen, so that I never need to zoom or scroll sideways. | **AC-09** Given a screen 320, 390, 768, 1280 or 1920 px wide, When any page loads, Then there is no horizontal scrolling. <br> **AC-10** Given a 390 px wide screen, When I open the menu, Then all seven links are shown and navigation links, the menu button and the language selector are each at least 44 × 44 px. <br> **AC-10b** Given JavaScript is disabled, When any page loads at 390 px, Then all seven links are reachable (the menu is a native `<details>`). |
| **US-05** | As a keyboard or screen-reader user I want landmarks, a skip link and visible focus, so that I can use the site without a mouse. | **AC-11** Given I press Tab once on any page, When focus lands, Then it is on the skip link whose text comes from `content/<lang>.json`, and activating it makes `main` the active element. <br> **AC-12** Given I tab through a page, When each control gets focus, Then its computed outline is at least 2 px wide and at least 3:1 against the adjacent colour and the control is not hidden. <br> **AC-13** Given an automated axe-core check, When it runs on each page at desktop and mobile size, Then it reports 0 violations. |
| **US-06** | As a visitor I want to contact the owner safely, so that I do not need a phone number or address. | **AC-14** Given I open the contact page, When it loads, Then one GitHub profile link and a privacy statement are shown, and no phone number, street address, ID or e-mail address. <br> **AC-15** Given I follow that link, When it opens, Then it points to `https://github.com/shishl0`, has `rel="noopener noreferrer"`, and no external link on the site is used except GitHub links and project links marked public. |
| **US-07** | As a visitor who follows a broken link I want a helpful page, so that I am not stranded. | **AC-16** Given I open a URL that does not exist, such as `/zzz` or `/ru/education/zzz`, When the server answers, Then the status is 404, the page is styled, and it links to `/kk/`, `/ru/`, `/en/`. |
| **US-08** | As the owner I want to change text by editing JSON only, and be stopped from publishing unconfirmed text, so that I can maintain the site safely. | **AC-17** Given I edit a value in `content/en.json`, When I run `npm run build`, Then only the English pages change. <br> **AC-18** Given a key exists in one language file and not in another, When the checker runs, Then it fails and names the key. <br> **AC-19** Given any `[[FACT: …]]` placeholder is left in a content file, When the checker runs, Then it fails. <br> **AC-19b** Given a content file differs from the version the owner confirmed (its SHA-256 is recorded in `content/owner_confirmation.json`), When the checker runs, Then it fails and names the file. <br> *AC-17, AC-18, AC-19, AC-19b and AC-29 are negative-path criteria: they are executed with fixtures that the checker must report as failures, in addition to the green real run.* |

Added after the review (C-04, C-05) to give every FR and NFR at least one criterion:

| ID | Requirement | Acceptance criterion |
|---|---|---|
| AC-20 | FR-04 | Given the home page, Then it contains an `<ol>` of four waypoints, the SVG is `aria-hidden`, and with `prefers-reduced-motion: reduce` the computed animation is none. |
| AC-21 | FR-07, FR-09 | Given the interests and plans pages, Then each has at least one non-empty item in each language. |
| AC-22 | FR-08 | Given a project with `public: false`, Then no `<a>` is rendered for it; given `public: true`, Then the link has `rel="noopener noreferrer"`. |
| AC-23 | FR-13 | Given any page, Then it has a non-empty title and description, `lang`, canonical `<siteUrl>/<lang>/<page>/` and three hreflang alternates plus `x-default`. `siteUrl` is one config value, set when the subdomain exists. |
| AC-24 | FR-14 | Given the templates and the build script, Then no visible text is hard-coded (a scan finds no literal text node outside `content/`). |
| AC-25 | FR-15, FR-02 | Given a clean checkout, When `npm run build` runs, Then it exits 0, `dist/` holds exactly 23 HTML files and no reference dangles. |
| AC-26 | NFR-06 | Given each page loaded cold in Chrome, Then transferred bytes ≤ 200 KB and requests ≤ 12. |
| AC-27 | NFR-05 | Given the deployed URL, Then `http://` redirects to `https://` and the CSP and `X-Content-Type-Options` headers are present. |
| AC-28 | NFR-04 | Given all 23 pages loaded in Chrome, Then no request leaves the origin, no cookie is set by the site and storage is empty. |
| AC-29 | R-03, NFR-04 | Given `dist/`, `content/` and `docs/`, Then the detector finds no student-ID shape, 12-digit IIN-like number, phone-like number, street word or grade word; and a fixture containing a fake ID and a fake phone is flagged (positive control). |
| AC-30 | FR-16 | Given any page, Then the footer names the AI tool and model and says that facts and decisions are the owner's, in the page language. |

## 6. Prioritised backlog and iterations (MoSCoW, time-boxed)

| Rank | Item | Requirements / ACs | Priority | Time-box | Iteration |
|---|---|---|---|---|---|
| 1 | Repository, README, AGENTS.md, build script, JSON content schema | FR-14, FR-15, NFR-07 · AC-17…AC-19b, AC-24, AC-25 | Must | 1.5 h | 1 |
| 2 | Root page, three language trees, language selector, metadata | FR-01, FR-02, FR-03, FR-13 · AC-01…AC-05, AC-23 | Must | 1 h | 1 |
| 3 | Seven content pages with owner-confirmed content in three languages | FR-04…FR-10, FR-16 · AC-06…AC-08, AC-14, AC-21, AC-30 | Must | 2 h | 1 |
| 4 | Responsive layout and `<details>` navigation | NFR-01, NFR-03 · AC-09, AC-10, AC-10b | Must | 1 h | 1 |
| 5 | Accessibility, keyboard, reduced motion, contrast | NFR-02 · AC-11…AC-13, AC-20 | Must | 1.5 h | 2 |
| 6 | Route graphic (the one animated element) | FR-04, NFR-06 · AC-20, AC-26 | Should | 0.5 h | 2 |
| 7 | 404 page, `.htaccess` security headers | FR-12, NFR-05 · AC-16, AC-27 | Should | 0.5 h | 2 |
| 8 | Automated tests, manual test with another person, security review, privacy detector | NFR-02…NFR-04, NFR-08 · AC-02, AC-15, AC-28, AC-29 | Must | 2 h | 2 |
| 9 | Deployment to InfinityFree, deployed-site tests, release archive | NFR-04, NFR-05, NFR-09, NFR-10 · AC-27 | Must | 1.5 h | 2 |
| 10 | Fourth language, dark theme, print stylesheet | — | Could | — | not planned |

- **Iteration 1 (baseline → first usable version):** items 1–4. Exit: `npm run build` produces the root and the 21 content pages (22 pages); AC-01…AC-08, AC-17…AC-19b pass.
- **Iteration 2 (hardening and launch):** items 5–9. Exit: 23 pages including the 404; AC-09…AC-16, AC-20…AC-30 pass; public HTTPS URL tested.
- **Definition of done:** the DoD of the assignment (HTTPS site, no broken links or assets, complete trilingual content, evidence traceable from requirement to test to deployment, owner can explain the code).

## 7. Teacher supervision checkpoints — what changed

The assignment lists five checkpoints (teacher reviews of requirements, design, prototype, quality and launch). **The owner reported on 6 December 2026 that none of them was held.** Nothing is invented; the rows below say so.

| Checkpoint | Held? | What the teacher asked to change | What was changed |
|---|---|---|---|
| #01 Requirements approval | no (owner, 6 Dec 2026) | — | — (v1.1 changes came from the owner's answers and an AI review, not from the teacher) |
| #02 Design approval | no | — | — |
| #03 Prototype review | no | — | — |
| #04 Quality review | no | — | — |
| #05 Launch review | no | — | — |

## 8. Hosting-dependent requirements (added after the review, C-07)

| Requirement | Depends on the host? | If the host does not allow it | How it is checked |
|---|---|---|---|
| NFR-05 HTTPS redirect, CSP header, nosniff | `.htaccess` must be honoured | CSP as `<meta http-equiv>` (weaker: ignores `frame-ancestors`), record it | `curl -I` on the deployed URL |
| AC-16 custom 404 | `ErrorDocument` must be honoured | a 404 page cannot be shown for nested paths; record it | request `/zzz` and `/ru/education/zzz` |
| NFR-04 no cookie | the host's anti-bot check may set a cookie and show a challenge page | cannot be removed on the free plan; disclose it as deviation `D-01` in the privacy statement | record `Set-Cookie` and `document.cookie` on the deployed URL |
| NFR-04 no logs | the host keeps access logs | cannot be changed; disclosed | privacy statement text |
| NFR-06 compression | the host may not gzip text | pages are small enough uncompressed; measured | encoded bytes in Chrome |

**Deviations measured on the public site (6 Dec 2026).** A deviation is a place where the deployed site does not meet a requirement exactly as written; it is recorded here, not hidden. Evidence: `evidence/live/headers.txt`, `evidence/live/requests.txt`, `docs/08_deployment.md`.

| ID | Requirement | What the free host does | Effect on the visitor | Why it is accepted |
|---|---|---|---|---|
| D-01 | AC-02, NFR-04 (no cookie, no script needed) | on a visitor's first visit the host answers with a small page that runs its own JavaScript (`/aes.js`), sets a JavaScript cookie `__test` (not `HttpOnly`, not `Secure`, expires about six hours after the visit (measured: 6.00 h)) and reloads the page as `?i=1` | a browser with JavaScript switched off, a command-line client or a link-preview bot does not reach the site's pages; a normal browser needs about one extra round trip on the first visit | cannot be switched off on the free plan; the site's own files set no cookie, store nothing and contain no `<script>` (tests T-19, T-22); the privacy text tells the visitor that the host "may show its own security-check page" |
| D-02 | NFR-06, AC-26 (at most 12 requests per page) | the same browser check adds **2 requests** (the first, script-only answer and `/aes.js`) to the first visit | on the Kazakh pages (which need one more font file) a first visit shows 14 responses: **12 of the site (exactly the limit) + 2 of the host**; Russian pages 10 + 2, English 8 + 2 | the site's own requests meet the limit; the test counts them separately and accepts at most 2 host requests; fewer own requests are possible only by merging font files (listed as next improvement) |

## 9. Change log after the baseline (v1.0 → v1.1)

| ID | Date | Change | Reason / source | Checked how |
|---|---|---|---|---|
| C-01 | 6 Dec | Major = Information Systems, enrolled 2024; subject list of 10 passed subjects; interests, achievements, activities and plans filled from the owner's answers | owner answers in chat | owner confirmation record (AC-19b) |
| C-02 | 6 Dec | FR-05 / AC-07: previous school is **not published** (owner's decision), the page says so | owner answer "skip"; also AI review R10 asked for a resolved fallback | test AC-07 |
| C-03 | 6 Dec | FR-10 rewritten to a GitHub-only contact; FR-11 and the copy button withdrawn; AC-14/AC-15 rewritten; the site ships **no JavaScript** | owner answer "only GitHub"; AI review R4 (contradiction between FR-10, FR-11 and docs/02) is resolved by removing the e-mail feature | build output has no `<script>` |
| C-04 | 6 Dec | AC-20…AC-28 added so every FR and NFR has a criterion; "Verified by" column added | AI review R5 (checked: FR-04/07/08/09/14/15 and NFR-05/06/09 had no AC — true) | traceability table |
| C-05 | 6 Dec | AC-10b, AC-11, AC-12, AC-09/10 rewritten (widths, skip-link text from content, measurable focus) | AI review R8, R9 (accepted; the proposal to add `aria-expanded` and Escape handling was **rejected**, see docs/ai) | tests T-13…T-15 |
| C-06 | 6 Dec | FR-16 and AC-30 (AI-use footer) added | AI review R13 (E-8 promised a disclosure that no requirement provided) | test AC-30 |
| C-07 | 6 Dec | NFR-04, NFR-05, NFR-06, NFR-09 rewritten to be host-aware and measurable; §8 table added | AI review R3, R7 (the host-dependence is real and must be recorded; to be measured on the deployed site) | T-22 on the public URL |
| C-08 | 6 Dec | AC-19b added (confirmation hash per content file, **per file** and not per key as the review proposed) | AI review R2 (accepted in corrected form: per-key hashes would force the owner to confirm hundreds of strings one by one) | fixtures |
| C-09 | 6 Dec | AC-29 and the detector patterns (kk/ru/en words, 12-digit number, positive control); scan scope includes `docs/` | AI review R1, R12; the student number found in `docs/02` was removed and the local history rewritten before any push | detector fixture |
| C-10 | 6 Dec | iteration exits corrected (22 pages in iteration 1, 23 in iteration 2); "bilingual" → "trilingual"; time-boxes and priorities added | AI review R6 (checked: 404 is in iteration 2, so "23 pages" in iteration 1 was wrong) | — |
| C-11 | 6 Dec | NFR-03 made measurable through the manual test | AI review R14 (accepted) | M-01 |
| C-12 | 6 Dec | after the code review (exchange 06): text enlarged to 200 % must not overflow or overlap (CSS, test T-13); links only in the projects list and every `url` key must be https (build); T-28 added for AC-07; T-29 added for the build's own checks; HSTS header added; M-04 manual accessibility checklist added; the privacy scan covers `src/`, README, AGENTS and `package.json` and catches lower-case or spaced IDs and dotted phone numbers | AI review F3, F4, F7, F9, F10, F11, F12 (see `docs/ai/06_evaluation.md`) | T-13, T-28, T-29, T-07 |
| C-13 | 6 Dec | visual redesign only (release v1.1): dark side column / header, home hero with layered ridges, new type hierarchy, dark language and 404 pages; **no text, key, page or file was added or removed**; the 404 test now expects the night background; focus ring on the dark frame is steppe gold | the owner asked for a better design after the question "did you check the design?"; done by the assistant directly in the main session within about one hour (exchange 08) | full local suite (77 tests, 64 passed, 0 failed, 13 skipped), then the 13 deployed tests; contrast ratios in docs/03 §8 |
