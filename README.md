# Kanat Bizhan — personal website

A small static website in **Kazakh, Russian and English**: home (with a "route" from KBTU to now to next), education, subjects, interests, projects, plans and contact. All text lives in three JSON files; one dependency-free Node script turns them into plain HTML that can be uploaded to any web server (the target is InfinityFree with a free subdomain). The site ships **no JavaScript, no cookies, no forms and nothing from other websites** in its own files. (The free host's own browser check adds one script and one cookie on a first visit; this is recorded as deviation D-01 in `docs/01_requirements.md` §8.) Public site: https://bizhans.infinityfreeapp.com, released as tag `v1.0`.

The requirements, design, tests, privacy decisions and AI records are in `docs/`. This README says how to run, test, edit and deploy the project.

## Status

Built with an AI coding assistant (Claude Code, model Claude Sonnet 5.5) as a university assignment (Software Engineering, KBTU). Every fact about the owner comes from the owner; nothing is guessed (see "The placeholder rule"). Before a release the owner must read the three language versions and record that with `node scripts/confirm_content.mjs --yes`; until then the test T-23 stays red on purpose.

## Requirements

Node.js 20 or newer. The site itself has **no runtime dependencies**. The tests and diagram tools are development-only (`npm ci` installs exactly the locked versions of Vitest, puppeteer-core, axe-core and Mermaid; Mermaid is needed only to redraw the diagrams in `docs/diagrams/`, which needs `pandoc` and Chrome too, as does `tools/md2pdf.cjs`); the tests also need Google Chrome installed (path via `CHROME_PATH`, default is the macOS location).

## Commands

| Command | What it does |
|---|---|
| `npm run build` | Validates `content/*.json`, renders the site, writes it to `dist/` and checks the result. Prints how many `[[FACT: …]]` placeholders remain. |
| `npm run build -- --strict` | Same, but **fails and writes nothing** while any `[[FACT: …]]` remains. Use before every release. |
| `SITE_URL=https://name.example npm run build` | Writes absolute URLs into `canonical` and `hreflang` links (origin only, https, no path). Needed for the release build; without it the links are root-relative. |
| `npm test` | Builds, then runs the whole Vitest suite (about 2 minutes): content, structure, privacy, real-browser and accessibility tests. |
| `npm run test:report` | Same, and writes the machine-readable result to `evidence/results/vitest-local.json` (used by the traceability table). |
| `BASE_URL=https://name.example npm run test:deployed` | Runs the checks that need the public site (HTTPS, headers, real 404, language switching, fonts). Skipped when `BASE_URL` is not set. |
| `node scripts/privacy_scan.mjs dist content docs` | Looks for private details (identifier numbers, phone numbers, e-mail addresses). Exit code 1 when anything is found. |
| `node scripts/confirm_content.mjs` | Prints the SHA-256 of the three content files. With `--yes` it writes `content/owner_confirmation.json`. **Only the owner runs it with `--yes`, after reading the texts.** |
| `node scripts/traceability.mjs` | Generates `docs/06_traceability.md` from the acceptance criteria, the test titles and the JSON result. |
| `node scripts/licences.mjs` | Generates `docs/05_reuse_licences.md` from the installed packages. |
| `scripts/deploy_ftp.sh <host> <user>` | Uploads `dist/` into `/htdocs` by FTP over TLS. The password is typed in the terminal and never stored. |

The build exits with code 1 and a message that names the file and key when something is wrong. `dist/` is generated: it is not committed and can be deleted at any time.

## Folder map

```
content/kk.json  ru.json  en.json   all text of the site, identical key structure
content/owner_confirmation.json     created by the owner (hashes of the confirmed content files)
src/site.css                        the only stylesheet (design tokens as CSS variables, @font-face)
src/route.svg.html                  the decorative ridge-line drawing of the home page (inline SVG)
src/htaccess.txt                    copied to dist/.htaccess (HTTPS redirect, headers, 404, caching)
scripts/                            build.mjs (entry point), build/ (content_store, validator, renderer, site_writer, shared), privacy_scan.mjs, confirm_content.mjs, traceability.mjs, licences.mjs, deploy_ftp.sh
tests/                              Vitest tests (content, browser, a11y, deployed) and helpers
assets/fonts/                       self-hosted Onest and Source Serif 4 (.woff2) and their OFL licences
docs/                               requirements, privacy and ethics, design with UML, test plan, traceability, security, AI evidence
evidence/results/                   JSON results of test runs
tools/                              report and evidence PDF generators (development only: `node tools/build_pdfs.cjs <outDir>`, needs pandoc and Chrome)
dist/                               generated site (git-ignored)
```

What the build writes:

```
dist/index.html                     language choice (/)
dist/{kk,ru,en}/index.html          home pages
dist/{kk,ru,en}/<page>/index.html   education, subjects, interests, projects, plans, contact
dist/404.html                       custom error page (all three languages)
dist/assets/site.css, favicon.svg, fonts/*.woff2 and the licence files
dist/.htaccess
```

That is 23 HTML files: 1 root + 7 pages × 3 languages + 404. The path after the language prefix is the same in every language.

## How to edit content

1. Open `content/en.json`, `content/ru.json` and `content/kk.json`. They must have **exactly the same keys**.
2. Change a value, run `npm run build`, open `dist/<lang>/<page>/index.html`.
3. **A sentence or paragraph:** change the value of the key that holds the text (for example `pages.education.lead`) in all three files with the same meaning.
4. **A list item** (subject, hobby, activity, plan, project): copy an existing object inside the array **in all three files**, at the same position, and fill in every field. Subjects: 6 to 10, each with one accurate sentence and no grades.
5. **Projects:** each has `name`, `text`, `public` and an optional `url`. A link is shown only if `public` is `true` and `url` is an `https://` address, identical in the three files.
6. **Contact:** the only contact is `contact.links` (the GitHub profile and the issues of this repository). The build rejects an at sign in any content value, so an e-mail address cannot be published by mistake.
7. **Page titles and descriptions** are `pages.<page>.title` and `pages.<page>.description`; keep a description under about 160 characters.
8. After any change to a content file the owner's confirmation no longer matches; read the change and confirm again with `node scripts/confirm_content.mjs --yes`.

Do not put text into `scripts/build.mjs`, `scripts/build/*.mjs` or `src/site.css`. Every visible word, label, alt/aria text, status message and metadata value comes from the content files (test T-26 checks this).

## The placeholder rule

Where a personal fact is needed and the owner has not given it, the content file contains `[[FACT: short description of what the owner must supply]]`. Nobody, human or AI, may guess a fact to fill it. `npm run build` counts the placeholders; `npm run build -- --strict` and test T-24 fail while any remain. At the moment there are none.

## What the build checks

- the three files parse as JSON and have identical key sets (arrays compared item by item); no value is empty; no value contains an at sign; `meta.lang` matches the file name;
- a project link needs `public: true` and an `https://` url, and is identical in all languages; contact links point only to GitHub;
- the generated pages: one `h1`, `lang` on `html`, no `<script>`, no inline `style=` or event handler, no third-party resource, every root-relative link and asset exists in `dist/`, and each page stays below 200 KB even if all font files were loaded.

## Deployment (InfinityFree, free subdomain)

1. `export SITE_URL=https://<your-subdomain>` (origin only), then `npm run build -- --strict && npm test`, then check the pages in a browser. Keep `SITE_URL` exported for the whole release: `npm test` rebuilds `dist/` and must build with the same absolute URLs that will be uploaded.
2. The owner creates the hosting account and the free subdomain and types every password personally. Never put a password, FTP login or token into this repository, a chat or a file (`.gitignore` excludes `.env*`, `*.pem` and `deploy.local.*`).
3. Upload the **contents** of `dist/` (not the folder itself) into `htdocs`: with `SITE_URL=https://<your-subdomain> scripts/deploy_ftp.sh <host> <user>` (it rebuilds strictly first and **requires** FTP over TLS: if the host cannot do it, the upload stops) or with the File Manager, including the hidden file `.htaccess`.
4. Run `BASE_URL=https://<your-subdomain> npm run test:deployed` and look at the site on a phone.
5. The site assumes it lives at the **root** of its (sub)domain, because all links are root-relative. The free subdomain's certificate covers the plain subdomain only, not `www.` and not sub-subdomains.
6. The free host runs its own browser check (a JavaScript cookie and one redirect with `?i=1`). It is the host's behaviour, not the site's; it is recorded in `docs/08_deployment.md` as a limitation.

## Privacy and ethics (summary of `docs/02_content_privacy_ethics.md`)

- Published: the name, KBTU, major, enrolment year, subject names and descriptions, the interests and activities the owner confirms, public projects, plans, the GitHub contact.
- Never published: student ID, IIN, passport, date of birth, home address, phone number, e-mail address, messenger handles, grades or GPA, the previous school, certificates or other documents, names or photos of other people, passwords or tokens.
- The site sets no cookies, uses no storage, has no analytics and loads nothing from other websites.
- The footer states that an AI coding assistant was used.

## Licences

- Fonts: **Onest** (SIL OFL 1.1, The Onest Project Authors) and **Source Serif 4** (SIL OFL 1.1, Adobe), from Fontsource 5.3.1, self-hosted in `assets/fonts/` with their licence files.
- Own code, drawings and text are the owner's original work; no open-source licence has been chosen for them yet.
- No JavaScript, CSS, icon or image library is shipped to visitors. Development-only tools and their licences are listed in `docs/05_reuse_licences.md`.
