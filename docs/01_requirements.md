# 01 — Requirements baseline and Agile plan (T1)

Project: personal website of Kanat Bizhan (KBTU student) in Kazakh, Russian and English.
Baseline written on 6 December 2026, **before** any code was generated. Changes after the baseline are listed in the change log at the end.

## 1. Purpose, audience, goals

| | |
|---|---|
| **Purpose** | One small, truthful public page set that says who the student is academically: education, completed subjects, interests, achievements, activities, projects and plans. |
| **Target audiences** | (A) a teacher or teaching assistant who checks the TSIS #01 submission; (B) a classmate, employer or exchange-programme reader who wants a quick, honest profile; (C) a visitor using a phone, a keyboard only, or a screen reader. |
| **User goals** | pick a language at once; see the person's education and work in under a minute; reach the same page in another language without getting lost; contact the owner without the owner's phone, address or ID being exposed. |
| **Owner goals** | publish truthful content that is comfortable to make public; keep the site cheap (free hosting only), small and easy to edit; have verifiable engineering evidence (requirements → design → code → tests → review → deployment). |

## 2. Scope, constraints, exclusions, risks

**In scope.** Static website with a language-choice page, seven content pages in each of three languages, a custom 404 page, a contact method and a privacy statement; build script that turns JSON content into HTML; automated and manual tests; deployment to InfinityFree under a free subdomain with HTTPS.

**Constraints (from the assignment and the owner).**
- Languages: Kazakh (`kk`), Russian (`ru`), English (`en`); desktop and mobile.
- Free hosting only (InfinityFree + free subdomain). Nothing may be bought: no domain, no paid hosting, no paid AI subscription.
- Original design and text; the site must not be similar to other students' sites.
- Truthful content only; no private identifiers (student ID, IIN, passport), no home address, no phone number, no grades, no documents.
- Deadline: 6 December 2026, 23:59:59.
- One person, one day of calendar time: the plan must be small.

**Out of scope (exclusions).** Login and accounts (no private area is needed, so no cosmetic login is built); a blog; a content-management system; a database; server code (PHP); comments; analytics; web fonts or scripts from third parties; a photograph of another person; a custom domain; extra languages (Turkish etc.) — only as a possible later improvement.

**Risks (before coding).**

| ID | Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| R-01 | AI-generated or machine-translated Kazakh/Russian text is wrong, stiff or biased | high | high (incomplete requirement) | translation is checked by an independent second pass **and** by the owner; consistent glossary; wrong text is removed rather than shipped |
| R-02 | The generator invents facts (awards, subjects, projects) | medium | high (false claims) | all personal facts come only from the owner; placeholders `[[FACT: …]]` stay in the content until replaced; a test fails while any placeholder remains |
| R-03 | Oversharing (documents, phone, address, grades, ID) | medium | high | every personal detail is classified public / private / omitted before it enters `content/`; only "public" may be written |
| R-04 | Kazakh letters (Ә Ғ Қ Ң Ө Ұ Ү Һ І) show as boxes or in a fallback font | medium | medium | a font that contains them was chosen after a glyph test; checked in the browser on the deployed site |
| R-05 | Free hosting limits (`.htaccess` restrictions, anti-bot page, downtime) | medium | medium | static files only; deployment test in a real browser; limitations written down |
| R-06 | Generated code brings unused dependencies, inline scripts, secrets | medium | medium | zero runtime dependencies; code inspection; CSP without inline scripts; secret scan |
| R-07 | Time: deadline is the same day as the baseline | high | high | small scope; iteration 1 delivers a complete (if plain) bilingual-ready site; polish only in iteration 2 |

## 3. Functional requirements

| ID | Requirement | Priority |
|---|---|---|
| FR-01 | The root page `/` lets the visitor choose Қазақша, Русский or English. Each name is written in its own language. No automatic redirect and no stored preference. | Must |
| FR-02 | Each language has the same seven pages under `/kk/`, `/ru/`, `/en/`: home, education, subjects, interests, projects, plans, contact. The path after the language prefix is identical in all three languages. | Must |
| FR-03 | Every page shows a language selector with the other two languages. A link leads to **the same page** in that language. The current language is marked. | Must |
| FR-04 | The home page has a short introduction and the "route" — the visitor's path (school → KBTU → now → next) drawn as a mountain ridge line and also written as a plain list. | Must |
| FR-05 | The education page names KBTU, the major, the study year and the previous high school. | Must |
| FR-06 | The subjects page lists 6–10 completed subjects with an accurate one-sentence description each and **no grades**. | Must |
| FR-07 | The interests page lists hobbies, achievements and extracurricular activities. | Must |
| FR-08 | The projects page shows projects or evidence of skills. A link is rendered only when the content marks it `public: true`; otherwise only text is shown. | Must |
| FR-09 | The plans page states future study and career plans. | Must |
| FR-10 | The contact page offers exactly one safe contact method (an e-mail address chosen for this purpose) and a short privacy statement saying what is published, what is not and that the site sets no cookies and has no analytics. | Must |
| FR-11 | The contact page has a "copy address" button. It reports success or failure in the page language; without JavaScript the address is still readable text. | Should |
| FR-12 | A custom 404 page exists, is bilingual-safe (shows all three languages) and links to the three home pages. | Should |
| FR-13 | Every page has a title and description in its own language, `<html lang>` equal to the language, UTF-8, a canonical URL and `hreflang` alternates (including `x-default`). | Must |
| FR-14 | All visible text, alt text, labels, status messages and metadata come from `content/<lang>.json`; no text is hard-coded in templates. | Must |
| FR-15 | A single command builds the whole site into `dist/`; the output is plain static files that can be uploaded by File Manager or FTP. | Must |

## 4. Non-functional requirements

| ID | Quality | Requirement (measurable) |
|---|---|---|
| NFR-01 | Responsiveness | No horizontal scrolling and no clipped content at widths 320, 390, 768, 1280 and 1920 px; interactive targets at least 44 × 44 CSS px on the 390 px layout. |
| NFR-02 | Accessibility | Target WCAG 2.2 AA. axe-core reports 0 violations on every page at desktop and mobile widths; text contrast ≥ 4.5:1; skip link, landmarks, one `h1` per page, visible focus, full keyboard operation, `prefers-reduced-motion` respected, meaningful alt text. |
| NFR-03 | Usability | Every page is reachable from the home page in at most two clicks; the navigation has the same order and names on every page; text lines are at most 75 characters wide. |
| NFR-04 | Privacy | No cookies, no `localStorage`, no analytics, no third-party requests; no phone, address, ID, grades or documents anywhere in the output; every personal detail has a public/private/omitted classification. |
| NFR-05 | Security | HTTPS only (HTTP redirects); Content-Security-Policy `default-src 'self'` with no inline script; no forms and no server code; no secrets in the repository; no runtime dependencies; dev dependencies only for tests. |
| NFR-06 | Performance | Each page transfers at most 200 KB (HTML + CSS + JS + fonts + images) in at most 12 requests; no render-blocking script; animation uses only CSS `stroke-dashoffset`/`opacity` and runs once. |
| NFR-07 | Maintainability | Content (JSON) is separate from templates and CSS; a new paragraph is added by editing JSON only; build script has no dependencies; tests run with one command; README and AGENTS.md describe commands and conventions. |
| NFR-08 | Internationalisation | The three JSON files have identical key sets; no empty or untranslated value; correct `lang` on `<html>` and on any inline passage in another language; Kazakh letters render in the site font. |
| NFR-09 | Compatibility | Works in current Chrome (automated), and in Safari and a second mobile browser if the owner can test them (manual, recorded honestly); content is readable with JavaScript disabled. |
| NFR-10 | Dependability | Source is kept in a git repository with a remote copy and a release archive; a failed request ends on the custom 404 page, not on a blank page. |

## 5. User stories with Given / When / Then

| ID | Story | Acceptance criteria |
|---|---|---|
| **US-01** | As a visitor I want to choose my language first, so that I read the site in the language I understand. | **AC-01** Given I open `/`, When the page loads, Then I see links "Қазақша", "Русский", "English" and each leads to `/kk/`, `/ru/`, `/en/`. <br> **AC-02** Given I open `/`, When I do nothing, Then I am not redirected and no cookie or storage entry is created. |
| **US-02** | As a visitor reading one page I want to switch language without losing my place, so that I can compare or read in another language. | **AC-03** Given I am on `/ru/education/`, When I choose "English", Then I arrive at `/en/education/`. <br> **AC-04** Given any of the 21 pages, When I look at the language selector, Then the current language is marked (`aria-current`) and the other two are links. <br> **AC-05** Given I switch language, When the new page opens, Then its `<html lang>` and title are in the new language. |
| **US-03** | As a teacher or employer I want to see education, subjects and projects quickly, so that I can judge the person's background. | **AC-06** Given I am on the home page, When I use the main navigation, Then I can open education, subjects, interests, projects, plans and contact. <br> **AC-07** Given I open the education page, When it loads, Then it names KBTU, the major and the previous school. <br> **AC-08** Given I open the subjects page, When it loads, Then 6–10 subjects are listed with a description and no grades. |
| **US-04** | As a mobile visitor I want a navigation that fits the screen, so that I never need to zoom or scroll sideways. | **AC-09** Given a 390 px wide screen, When any page loads, Then there is no horizontal scrolling. <br> **AC-10** Given a 390 px wide screen, When I open the menu button, Then all seven links are shown and each is at least 44 px tall. |
| **US-05** | As a keyboard or screen-reader user I want landmarks, a skip link and visible focus, so that I can use the site without a mouse. | **AC-11** Given I press Tab once on any page, When focus lands, Then it is on a visible "Skip to content" link that moves focus to `main`. <br> **AC-12** Given I tab through a page, When each control gets focus, Then a visible focus ring appears. <br> **AC-13** Given an automated axe-core check, When it runs on each page at desktop and mobile size, Then it reports 0 violations. |
| **US-06** | As a visitor I want to contact the owner safely, so that I do not need a phone number or address. | **AC-14** Given I open the contact page, When it loads, Then one e-mail address and a privacy statement are shown, and no phone number, street address or ID. <br> **AC-15** Given JavaScript is available, When I press "copy address", Then the address is copied and a status message in the page language appears; if copying fails, a message tells me to select the text. |
| **US-07** | As a visitor who follows a broken link I want a helpful page, so that I am not stranded. | **AC-16** Given I open a URL that does not exist, When the server answers, Then the custom 404 page is shown with links to `/kk/`, `/ru/`, `/en/`. |
| **US-08** | As the owner I want to change text by editing JSON only, so that I can maintain the site without touching templates. | **AC-17** Given I edit a value in `content/en.json`, When I run `npm run build`, Then only the English pages change. <br> **AC-18** Given a key exists in one language file and not in another, When tests run, Then they fail and name the key. <br> **AC-19** Given any `[[FACT: …]]` placeholder is left in a content file, When tests run, Then they fail. |

Every AC is mapped to a test in the traceability table (`docs/06_traceability.md`).

## 6. Prioritised backlog and iterations (MoSCoW)

| Rank | Item | Requirements | Iteration |
|---|---|---|---|
| 1 | Repository, README, AGENTS.md, build script, JSON content schema | FR-14, FR-15, NFR-07 | 1 |
| 2 | Root page, three language trees, language selector, metadata | FR-01, FR-02, FR-03, FR-13 | 1 |
| 3 | Seven content pages with real, owner-confirmed content in three languages | FR-04 … FR-10 | 1 |
| 4 | Responsive layout and mobile navigation | NFR-01, NFR-03 | 1 |
| 5 | Accessibility, keyboard, reduced motion, contrast | NFR-02 | 2 |
| 6 | Route graphic (the one animated element) | FR-04, NFR-06 | 2 |
| 7 | Contact copy button, 404 page, security headers | FR-11, FR-12, NFR-05 | 2 |
| 8 | Automated tests, manual test with another person, security review | NFR-02, NFR-08, NFR-10 | 2 |
| 9 | Deployment to InfinityFree, deployed-site tests, release archive | NFR-05, NFR-10 | 2 |
| 10 (Could) | Fourth language, dark theme, print stylesheet | — | not planned |

- **Iteration 1 (baseline → first usable version):** items 1–4. Exit: `npm run build` produces all 23 pages; the site opens locally in three languages.
- **Iteration 2 (hardening and launch):** items 5–9. Exit: tests green, review findings handled, public HTTPS URL tested.

## 7. Teacher supervision checkpoints — what changed

The assignment lists five checkpoints. **No outcome of any checkpoint has been reported to the assistant that prepared this document.** The rows are therefore left as "not recorded" and are completed only with what the teacher really said; nothing is invented.

| Checkpoint | Held? | What the teacher asked to change | What was changed |
|---|---|---|---|
| #01 Requirements approval | not recorded | — | — |
| #02 Design approval | not recorded | — | — |
| #03 Prototype review | not recorded | — | — |
| #04 Quality review | not recorded | — | — |
| #05 Launch review | not recorded | — | — |

## 8. Change log after the baseline

| Date | Change | Reason |
|---|---|---|
| 6 Dec 2026 | (baseline) | — |
