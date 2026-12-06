# Kanat Bizhan — personal website

A small static website in **Kazakh, Russian and English**: home (with a "route" from school to KBTU to now to next), education, subjects, interests, projects, plans and contact. All text lives in three JSON files; one dependency-free Node script turns them into plain HTML that can be uploaded to any web server (the target is InfinityFree with a free subdomain).

Requirements, design and the privacy/ethics decisions are in `docs/`. This README says how to run, edit and deploy the project.

## Status

This is the **first generated version** (iteration 1). The layout, navigation, language switching, contact script and build checks work, but **the owner has not yet supplied any personal facts**. Every missing fact is a placeholder written as `[[FACT: what the owner must supply]]` (see "The placeholder rule"). Until they are replaced the site must not be published. The only facts used so far are the name (Kanat Bizhan), the university (KBTU, Almaty) and the statement that the site was built with an AI coding assistant.

## Requirements

Node.js 20 or newer. Nothing else: **there are no dependencies**, so do not run `npm install` (there is nothing to install).

## Commands

| Command | What it does |
|---|---|
| `npm run build` | Validates `content/*.json`, renders the site, writes it to `dist/` and checks the result. Prints how many `[[FACT: …]]` placeholders remain. |
| `npm run build -- --strict` | Same, but **fails and writes nothing** while any `[[FACT: …]]` remains. Use it before every release. |
| `SITE_URL=https://name.example npm run build` | Optional: writes absolute URLs into `canonical` and `hreflang` links (origin only, https, no path). Without it the links are root-relative (`/kk/education/`). |
| `npm test` | **Planned, not available yet.** The owner will add test tools later (Vitest, puppeteer-core, axe-core, see `docs/03_design.md` section 10) as `devDependencies`. |

The build exits with code 1 and a message that names the file and key when something is wrong. `dist/` is generated: it is not committed (see `.gitignore`) and can be deleted at any time.

## Folder map

```
content/kk.json  ru.json  en.json   all text of the site, identical key structure
src/site.css                        the only stylesheet (design tokens as CSS variables, @font-face)
src/app.js                          40 lines: assembles the contact address and the "copy address" button
src/route.svg.html                  the decorative ridge-line drawing of the home page (inline SVG)
src/htaccess.txt                    copied to dist/.htaccess (HTTPS redirect, headers, 404, caching)
scripts/build.mjs                   the build: load, validate, render, write, verify
assets/fonts/                       self-hosted Onest and Source Serif 4 (.woff2) and their OFL licences
docs/                               requirements, content/privacy/ethics, design, diagrams (do not edit by hand)
dist/                               generated site (git-ignored)
```

What the build writes:

```
dist/index.html                     language choice (/)
dist/{kk,ru,en}/index.html          home pages
dist/{kk,ru,en}/<page>/index.html   education, subjects, interests, projects, plans, contact
dist/404.html                       custom error page (all three languages)
dist/assets/site.css, app.js, favicon.svg, fonts/*.woff2 and the licence files
dist/.htaccess
```

That is 23 HTML files: 1 root + 7 pages x 3 languages + 404. The path after the language prefix is the same in every language.

## How to edit content

1. Open `content/en.json`, `content/ru.json` and `content/kk.json`. They must have **exactly the same keys**.
2. Change a value, run `npm run build`, open `dist/<lang>/<page>/index.html`.
3. **Add a sentence or paragraph:** change the value of the key that holds that text (for example `pages.education.lead`). Write the same meaning in all three files. If you want a separate new paragraph, a new key is needed in all three files and one line in `scripts/build.mjs`.
4. **Add an item to a list** (a subject, hobby, achievement, activity, plan or project): copy an existing object inside the array **in all three files**, at the same position, and fill in every field. Lists are arrays, so `items.0` and `items.1` must exist in every language or the build fails. Subjects should be 6 to 10, each with one accurate sentence and no grades.
5. **Projects:** each project has `name`, `text`, `public` (true or false) and an optional `url`. A link is shown only if `public` is `true` and `url` is an `https://` address; otherwise only the text is shown. `public` and `url` must be the same in the three files. Publish a link only after you have decided that the repository may be public.
6. **E-mail:** `contact.emailUser` and `contact.emailDomain` hold the two halves of the address. Never write the address as one string and never write the at sign in a content file; the build rejects it. The page shows `user (at) domain`, and `src/app.js` turns it into a link and adds a copy button.
7. **Page titles and descriptions** are `pages.<page>.title` and `pages.<page>.description`. Keep a description under about 160 characters (the build warns).

Do not put text into `scripts/build.mjs`, `src/*.css` or `src/app.js`. Every visible word, label, alt/aria text, status message and metadata value comes from the content files.

## The placeholder rule

Where a personal fact is needed and the owner has not given it, the content file contains `[[FACT: short description of what the owner must supply]]` (the description is in English in all three files). Nobody, human or AI, may guess a fact to fill it. On the pages a placeholder is shown highlighted (`<mark class="fact">`) so it is easy to see.

- `npm run build` counts the placeholders and prints the number.
- `npm run build -- --strict` fails while any remain. The planned test (AC-19) will do the same.
- To resolve one: replace the whole `[[FACT: …]]` with the real text, in the language of the file.

## What the build checks

- the three files parse as JSON and have identical key sets (arrays compared item by item);
- no value is empty; no value contains an at sign; `meta.lang` matches the file name;
- a project link needs `public: true` and an `https://` url, and is identical in all languages;
- the generated pages: one `h1`, `lang` on `html`, no inline `<script>`, `style=` or event handler, no third-party resource, every root-relative link and asset exists in `dist/`, and each page stays below 200 KB even if all font files were loaded.

## Deployment (InfinityFree, free subdomain)

1. `npm run build -- --strict`, then check the pages in `dist/` in a browser.
2. In the InfinityFree File Manager (or by FTP) open the `htdocs` folder of the site and upload the **contents** of `dist/` (not the folder itself): `index.html`, `404.html`, `kk/`, `ru/`, `en/`, `assets/` and the hidden file `.htaccess` (enable "show hidden files").
3. The owner creates the hosting account and types every password personally; never put a password, FTP login or token into this repository, into a chat or into a file (`.gitignore` already excludes `.env*`, `*.pem` and `deploy.local.*`).
4. Open the site over HTTPS, then `http://` (it must redirect), then a wrong address (it must show `404.html`). Check the response headers (Content-Security-Policy, X-Content-Type-Options, Referrer-Policy, Permissions-Policy). Free hosting may ignore some `.htaccess` directives; write down what you observe.
5. The site assumes it lives at the **root** of its (sub)domain, because all links are root-relative.

## Privacy and ethics (summary of `docs/02_content_privacy_ethics.md`)

- Published: the name, KBTU, major, study year, previous school name (only if the owner confirms), subject names and descriptions, interests, achievements and activities the owner confirms, projects marked public, plans, one dedicated contact e-mail address.
- Never published: student ID, IIN, passport, date of birth, home address, phone number, messenger handles, grades or GPA, certificates or other documents, names or photos of other people, passwords or tokens.
- The site sets no cookies, uses no `localStorage`, has no analytics and loads nothing from other websites.
- Every fact comes from the owner. The footer states that an AI coding assistant was used.

## Licences

- Fonts: **Onest** (SIL OFL 1.1, The Onest Project Authors) and **Source Serif 4** (SIL OFL 1.1, Adobe), from Fontsource 5.3.1, self-hosted in `assets/fonts/` together with their licence files, which the build copies to `dist/assets/fonts/`.
- Own code, drawings and text are the owner's original work; no open-source licence has been chosen for them yet.
- No JavaScript, CSS, icon or image library is shipped to visitors. There are no runtime dependencies. Planned development-only tools: Vitest (MIT), puppeteer-core (Apache-2.0), axe-core (MPL-2.0), Mermaid (MIT); none is installed yet.
