# 02 — Content inventory, privacy classification and ethical risk assessment (T2)

Version 1.1, 6 December 2026 (v1.0 is in git history, tag `requirements-v1.0`). Changes come from the owner's answers and from the checked findings of the AI review (R1, R2, R3, R10–R13); see `docs/01_requirements.md` §9.

**What the "facts" test does and does not do.** `npm test` fails while a `[[FACT: …]]` placeholder exists. That only blocks facts that are marked as unknown. A plausible invented fact written without a placeholder would pass that test, so a second test compares each content file with the version the owner confirmed (`content/owner_confirmation.json`, AC-19b). The owner's reading remains the real control; the tests make it impossible to forget it or to change the text afterwards without noticing.

## 1. Classification of personal details

Legend. **public** = written on the site. **private** = exists, but never appears in the repository, the site or the evidence. **omitted** = not collected and not published at all. Every row has one final class.

| Detail | Class | Decided by / when | Where it appears | Note |
|---|---|---|---|---|
| Name as shown on the site: Kanat Bizhan (Latin spelling in all three languages) | **public** | owner, 6 Dec 2026 ("yes") | header, home, footer, repository | a Cyrillic spelling for kk/ru may replace it later (owner to supply) |
| University (KBTU), major (Information Systems), year of enrolment (2024) | **public** | owner, 6 Dec | education, home | no sensitive detail |
| Previous high school | **omitted** | owner, 6 Dec ("skip") | nowhere; the education page says it is not published | the assignment allows disclosing only what the owner is comfortable with |
| City or country of residence, nationality, gender, age, date of birth | **omitted** | policy | nowhere | "Almaty" appears only as the location of the university |
| Student ID (shape `NNLNNNNNN`), IIN (12 digits), passport number | **omitted** | policy; assignment forbids it | nowhere — not even in documents about the project | found once in an early draft of this table by the AI review (R1) and removed; the detector (AC-29) now searches `docs/` as well |
| Home address, phone number, messenger handles, e-mail address | **omitted** | owner, 6 Dec ("only GitHub") | nowhere | the only contact is GitHub |
| Grades, GPA, transcript, certificates, any document | **private** | owner supplied the grade list in chat only to choose subjects | **never** in repository, prompts, evidence or site | subjects are named and described, never graded; failed subjects are not listed |
| Completed subjects (names, one-sentence generic descriptions) | **public** | owner, 6 Dec (names chosen from his list; descriptions to be confirmed by him) | subjects | descriptions state what the subject is about, not what the owner achieved in it |
| Interests, achievements, extracurricular activities | **public** | owner, 6 Dec | interests | "no achievements to list yet" is stated, nothing is invented |
| Work with 1C (business-automation platform) | **public** (as an activity, no employer named) | owner, 6 Dec | interests, home | |
| Plans | **public** | owner, 6 Dec | plans | opinion about the future, no private data |
| GitHub username `shishl0` and the URLs of public repositories `smart-campus-checker` and `personal-site` | **public** | owner, 6 Dec ("GitHub only", "show the Smart Campus checker") | contact, projects | the profile is already public; only public repositories are linked |
| Git commit identity in the repository history | **public, minimised** | assistant, 6 Dec | git history | name "Kanat Bizhan" and the GitHub no-reply address; no personal e-mail |
| AI prompts and answers in `docs/ai/` | **public** after review | assistant | repository, `03_AI_Evidence.pdf` | contain no grades, no ID, no address; the one ID literal quoted by a reviewer was redacted |
| Names of classmates or teachers | **omitted** | policy | nowhere | no permission has been asked, so none is published |
| Photograph of the owner or others | **omitted** | owner, 6 Dec ("no photo") | nowhere | no image rights involved |
| Passwords, recovery codes, FTP/API tokens | **private** | policy | never stored | typed only by the owner on the provider's page or in the terminal |

## 2. Content inventory (all three languages)

Same inventory for `kk`, `ru`, `en`; the text itself is in `content/<lang>.json`. "Created by" says who made each item; "Owner / licence" says who may license it.

| Item | Type | Created by / source | Owner / licence | Languages | Notes |
|---|---|---|---|---|---|
| Page texts (seven pages, navigation, footer, 404, metadata) | text | facts supplied by the owner; wording drafted by **Claude Code (Anthropic), model Claude Sonnet 5.5**, reviewed by a second Claude run and by the owner on the date recorded in `content/owner_confirmation.json` | owner, who takes responsibility for the published text; the copyright status of AI-drafted text is uncertain (not settled by law everywhere) and is stated here instead of claimed away | kk, ru, en | AI translation is checked by a second pass and by the owner |
| Privacy statement | text | drafted by the AI from the policy in §6 | owner | kk, ru, en | states the free host's logs and security check |
| 404 page text | text | drafted by the AI | owner | kk, ru, en | |
| Route graphic on the home page | inline SVG | drawn by the AI assistant for this site, from the design in `docs/03_design.md` | owner (original work, no external asset) | language-independent (labels are HTML text) | decorative |
| Favicon / ridge mark | separate SVG file `favicon.svg` | drawn by the AI assistant for this site | owner (original work) | — | a file, not a data-URI, so `default-src 'self'` allows it |
| Onest font (Regular 400, SemiBold 600) | font files | Fontsource package `@fontsource/onest` 5.3.1 (checked: `package.json` says 5.3.1) | SIL Open Font License 1.1, © The Onest Project Authors | kk, ru, en | self-hosted; subsets latin / cyrillic / cyrillic-ext; licence file in `assets/fonts/` |
| Source Serif 4 (SemiBold 600) | font files | Fontsource package `@fontsource/source-serif-4` 5.3.1 (checked: also 5.3.1) | SIL Open Font License 1.1, © Adobe | kk, ru, en | self-hosted, same subsets, licence file in `assets/fonts/` |
| External link: https://github.com/shishl0 | link | owner's own GitHub profile | owner | all | public |
| External link: https://github.com/shishl0/smart-campus-checker | link | owner's public repository (course practice, public by the owner's decision) | owner | all | `public: true` |
| External link: https://github.com/shishl0/personal-site | link | owner's public repository of this site (created only after the owner's permission) | owner | all | `public: true` |
| Three sample sites named in the assignment | — | **consulted only** to study structure (identity, navigation, chronology); no text, code, layout or image is taken | their authors | — | listed so that "similar sites" cannot be claimed |
| Development tools (Vitest, puppeteer-core, axe-core, Mermaid) | software | npm | licences listed in `docs/05_reuse_licences.md` | — | never uploaded to the host |
| Photographs, certificates, documents, third-party scripts, CDN | — | none used | — | — | NFR-04 |

## 3. Privacy and ethical risk assessment

IDs use the form E-01 and cross-refer to the project register in `docs/01_requirements.md` §2 (R-03 ≡ E-01, R-02 ≡ E-03, R-01 ≡ E-04).

| ID | Topic | Risk | L / I | Control | Check | Owner | Residual | Status |
|---|---|---|---|---|---|---|---|---|
| E-01 (≡ R-03) | **Oversharing** | the owner or the AI adds a phone, address, ID, grade, school or a document "to look complete" | M / H | classification table is the gate; the site has no upload and no downloads; detector with kk/ru/en patterns over `dist/`, `content/`, `docs/` | AC-29 with a positive control (a fake ID and phone must be flagged) | owner | low | open until final release scan |
| E-02 | **Copyright** | text copied from the sample sites; icons or photos from the web; fonts without licence; AI output of uncertain status | M / M | all text original; no external images; fonts are OFL with licence files shipped; sample sites consulted only; AI authorship disclosed (FR-16) | test that the licence files exist; footer test AC-30 | owner | low | open |
| E-03 (≡ R-02) | **False claims** | generated text invents awards, subjects, projects, skills or dates | M / H | every fact from the owner; unknown facts stay `[[FACT: …]]`; descriptions of subjects are generic and confirmed by the owner; `content/owner_confirmation.json` pins the confirmed version | AC-19, AC-19b | owner | medium: the owner may confirm something without reading it | open |
| E-04 (≡ R-01) | **Bias in generated text** | stereotyped wording; Kazakh that is a calque of Russian or English; one language reads better than the others | M / M | neutral first-person wording; one glossary (`docs/10_glossary.md`); **independent pass = a second AI run with a different prompt that must list doubts, plus the owner's reading of kk and ru**; wording that cannot be verified is removed | recorded in `docs/ai/` (exchange on translation review) and in the report | owner | medium for Kazakh: a native reader may still prefer other words | open |
| E-05 | **Account security** | weak or reused password, password pasted into chat or file, token in the repository, hosting account taken over, plain-FTP password sniffed | M / H | the assistant never types passwords or captcha codes; the owner creates the accounts; **2-factor authentication on GitHub and a unique password for the host** (owner action); FTP password typed in the terminal and not stored, uploaded with TLS (`--ssl`) when the host offers it, otherwise the File Manager over HTTPS is used; `.gitignore` covers `.env` and deploy settings; secret scan of the working tree **and git history** before each push | scan result in `docs/07_security_review.md` | owner | low | open |
| E-06 | **Fairness of access** | the site is usable only with a mouse, only in one language, or only on fast networks | M / M | NFR-01, NFR-02, NFR-06, NFR-08; keyboard and mobile tests; no JavaScript needed | T-13, T-15 | assistant | low | open |
| E-07 | **Host-side tracking** | the free host sets a cookie for its security check and keeps logs, which contradicts a simple "no cookies" promise | H / L | the promise is limited to the site's own files; the privacy statement discloses the host's behaviour; recorded as deviation D-01 after measuring the deployed site | T-22, AC-02 | owner | low | **measured 6 Dec 2026**: one JavaScript cookie `__test` set by the host's check (D-01); the privacy text names the security-check page but **not the cookie** (limitation H-9 in `docs/08_deployment.md`, owner's decision pending) |
| E-08 | **AI-use disclosure** | the reader believes the code or text was written without AI | certain / M | footer on every page names tool and model and says the owner decides the facts (FR-16); the report has the AI-use record | AC-30 | assistant | low | open |

(The earlier E-6 "scraping of the e-mail address" was removed: no e-mail address is published.)

## 4. Content confirmation checklist (owner)

The owner confirms each page's final text in all three languages by reading it. The result is recorded in `content/owner_confirmation.json` as the SHA-256 of each confirmed content file and the date; if a file changes afterwards the test fails until the owner confirms again.

| Page | What the owner must check | Confirmed (date, how) | Language versions confirmed |
|---|---|---|---|
| home | introduction, four waypoints | — | — |
| education | major, year, "school not published" sentence | — | — |
| subjects | the 10 subjects and what each really covered | — | — |
| interests | ethical hacking (the only hobby), the achievements sentence ("none"), work with 1C | — | — |
| projects | the two projects and their descriptions | — | — |
| plans | wording of the three plans | — | — |
| contact | GitHub contact text, privacy statement | — | — |
| Kazakh and Russian wording | read by the owner (native Kazakh; Russian second language) | — | — |
| **Derived statements** (not given word for word by the owner; the owner keeps or deletes each) | (1) the route period "2024–2026" and "four semesters" (worked out from the enrolment year and the number of finished semesters); (2) the plan "become financially successful" (a softer wording of the owner's own "get rich"); (3) "Software Engineering course" and "as the course asked" in the project texts; (4) the AI tool and model named in the footer (Claude Code, Claude Sonnet 5.5); (5) "free hosting provider" in the privacy statement | — | — |

**How the confirmation is made.** `node scripts/confirm_content.mjs --yes` is typed by the owner in a terminal after reading the three files. A program cannot prove who typed it (a code review, finding F6, pointed this out: a TTY check would be false assurance, because any process can allocate a terminal). So the control is a rule of the process: the assistant does not run `--yes`; the owner types it in a terminal tab.

## 5. Safe contact method

One public contact: the owner's GitHub profile `https://github.com/shishl0`, and the issue tracker of the repository of this site, which a visitor may use to write. No e-mail address, no phone number and no form are published. A form would need a server, input validation, spam protection and storage of visitors' personal data, none of which the site needs.

## 6. Privacy statement (text used in all three languages, shortened)

"The pages of this site set no cookies, store nothing in your browser, have no analytics and load nothing from other websites. The free hosting provider may keep technical logs (your IP address, the time and the page) and may show its own security-check page; the owner does not control this. The site publishes only what the owner chose to publish: no phone number, address, student number, grades or documents. If you write on GitHub, your message is public on GitHub under GitHub's rules."
