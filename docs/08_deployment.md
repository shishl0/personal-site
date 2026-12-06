# 08 — Deployment and launch evidence (T8)

## 1. Summary

| Item | Value |
|---|---|
| Public address (HTTPS) | https://bizhans.infinityfreeapp.com (Kazakh `/kk/`, Russian `/ru/`, English `/en/`) |
| Hosting | InfinityFree, free plan; a free subdomain of `infinityfreeapp.com` that the owner created on 6 Dec 2026; nothing was bought |
| Launch date | 6 December 2026 (the upload was made in the evening, +05 time; the live checks below ran the same evening) |
| Released version | git tag `v1.0` = commit `78f648c2094aefb83bdb4b6fdd5dfa8e22f382fd` in https://github.com/shishl0/personal-site (public) |
| What was uploaded | the 37 files of `dist/`, built from that commit with `SITE_URL=https://bizhans.infinityfreeapp.com node scripts/build.mjs --strict`; SHA-256 of the sorted list of file hashes: `3fc9e195bdb4ccffaa1740a7cbeeb077496decc38e5c0b34a3ad55618a55b830` |
| How it was uploaded | FTP over TLS (`curl --ssl-reqd`) with `scripts/deploy_ftp.sh`; the owner typed the FTP password in the terminal (it is never stored, never on a command line, never in the repository). The script ended with `done: 37 files uploaded to /htdocs` |
| Final commit of the repository | the commit tagged `submission`; its id is written in `04_Demo.txt`. A document cannot contain the id of the commit that contains it, so the id is given outside the repository and the tag is the stable name |
| What changed after the release commit | only documents, test code that checks the public site, tools and evidence (check with `git diff --stat v1.0..submission`: nothing under `content/`, `src/`, `scripts/build*` or `assets/` differs) |

## 2. The release, step by step (what was actually run)

1. The owner read the three texts and confirmed them: `node scripts/confirm_content.mjs --yes`, typed by the owner on 6 Dec 2026 → `content/owner_confirmation.json` (SHA-256 of `kk.json`, `ru.json`, `en.json`; commit `a0a9034`). The first attempt was typed in the wrong folder and failed with "Cannot find module"; the second, inside the project folder, wrote the file.
2. Gates before publishing: privacy scan of the tree (91 files, no findings) and of the whole history with the project's detector plus a secrets list (18 commits, 159 file versions; one harmless hit: the word `mailto` in the deleted first-version script); strict build; the full suite on the release build with `SITE_URL` set: **77 tests, 64 passed, 0 failed, 13 skipped** (the 13 are the checks that need the public address).
3. Public repository created (`gh repo create shishl0/personal-site --public`), `main` and the tags pushed. Pushing over SSH was refused ("Permission denied (publickey)": this computer's key is not registered with GitHub), so the push was made over HTTPS with the credential helper of the GitHub CLI.
4. Tag `v1.0` (annotated) on commit `78f648c2094aefb83bdb4b6fdd5dfa8e22f382fd`.
5. `SITE_URL=https://bizhans.infinityfreeapp.com scripts/deploy_ftp.sh ftpupload.net <ftp user>`: strict rebuild, then one TLS-protected `curl` upload per file into `/htdocs`. The upload is slow (several seconds per file on this free host) but finished without an error.

## 3. Checks on the public site

Everything below was run against https://bizhans.infinityfreeapp.com after the upload, in real Google Chrome 158.0.8127.108 driven by puppeteer-core (the host's browser check stops command-line clients, so `curl` cannot be used for page checks). Raw outputs: `evidence/results/deployed-vitest.json`, `evidence/live/`, `evidence/screenshots/`.

| Check | Tool | Result |
|---|---|---|
| The thirteen deployed tests (certificate, http→https, 23 URLs with status 200, security headers, no cookie of the site, head/meta tags, links and assets of every page, page weight and request count, language switching on 21 pages, axe-core on 23 pages at two sizes, skip link and focus ring, 404 pages, Kazakh glyphs) | `BASE_URL=… ALLOWED_HOST_COOKIES=__test npx vitest run tests/deployed.test.mjs` | **13 passed, 0 failed.** The first run had 9 passed and 4 failed; all four were wrong assumptions of the tests, corrected in the tests (table in `docs/04_test_plan.md`), not in the site |
| Is the public site byte-for-byte the tagged build? Real Chrome fetched every file from the public address and hashed it with SHA-256 | `tools/verify_live.mjs` → `evidence/live/verify_live.txt` | **36 of 36 served files identical** to the release build; `.htaccess` is not served to visitors and is not compared (its effect is shown by the headers) |
| Response headers, redirect, cookies, 404, `/assets/` | `tools/live_headers.mjs` → `evidence/live/headers.txt` | the four security headers present on pages, on the 404 answer and on the stylesheet; HSTS on pages and 404 answers but not on the stylesheet response; 404 status with the styled page; `/assets/` is not listed (403 page of the host); one cookie, `__test`, set by the host (details in `docs/07_security_review.md` §6) |
| What a first visit costs | `tools/live_requests.mjs` → `evidence/live/requests.txt` | language choice page 10 requests of the site, Kazakh pages 12, Russian 10, English 8; every page also costs 2 requests of the host's browser check; no request to another origin |
| Can the site be rebuilt from the source alone? | fresh clone of tag `v1.0`, strict build with `SITE_URL` | **same hash** (see §7) |
| Screenshots | `tools/screenshots.mjs` → `evidence/screenshots/` | 19 pictures, see §4 |

## 4. Screenshots

`evidence/screenshots/manifest.json` records, for each picture, the requested address, the final address, the HTTP status, the page title, the `<html lang>` and the SHA-256 of the file. Taken on 6 Dec 2026 at 20:32 (+05).

| Desktop 1280 px | Phone 390 px |
|---|---|
| `desktop-language-choice.png` — `/` (final address `/?i=1`, see §5) | `phone-language-choice.png` |
| `desktop-kk-home.png`, `desktop-ru-home.png`, `desktop-en-home.png` | `phone-kk-home.png`, `phone-ru-home.png`, `phone-en-home.png` |
| `desktop-kk-education.png`, `desktop-ru-subjects.png`, `desktop-en-projects.png` | `phone-kk-education.png`, `phone-ru-subjects.png`, `phone-en-projects.png`, `phone-kk-menu-open.png` (menu opened) |
| `desktop-kk-contact.png`, `desktop-not-found.png` (status 404) | `phone-kk-contact.png`, `phone-not-found.png` (status 404) |

Two contact sheets made from these pictures (scaled down, with the file name above each picture; the full-size originals are in `evidence/screenshots/`):

![Desktop screenshots of the public site: language choice, Kazakh home, English projects, Kazakh education, Kazakh contact, 404 page](../evidence/screenshots/sheet-desktop.png)

![Phone screenshots of the public site: language choice, Kazakh home, Kazakh menu opened, Russian subjects, English projects, 404 page](../evidence/screenshots/sheet-phone.png)

16 page pictures answered 200, the two unknown addresses answered 404 with the site's own page, and the last picture is the opened phone menu. I looked at the Kazakh home page, the opened menu and the 404 page myself: the Kazakh letters (Ә, Қ, Ү, Ғ and others) are drawn by the site's fonts, the menu lists all seven links, the language selector is visible. That the fonts are used on every Kazakh page is asserted by the deployed test T-21, not by looking.

## 5. Hosting limitations seen

| # | Limitation | Effect | What was done |
|---|---|---|---|
| H-1 | **Browser check of the host.** On a visitor's first visit the host answers with a small script page, loads its own `/aes.js`, sets the JavaScript cookie `__test` (not `HttpOnly`, not `Secure`, about six hours (measured: 6.00 h)) and reloads the page as `?i=1` | the site's pages need JavaScript in the visitor's browser *because of the host*, although the site has none; command-line clients, validators and link-preview bots get an empty reply or the script page | recorded as deviation D-01 (`docs/01_requirements.md` §8); the tests allow exactly this cookie name and nothing else. **Confirmed by a person:** the tester of M-01 saw the host's page flash on his first visit and said the site could look broken (`docs/09`, D-M1) |
| H-2 | the same check adds 2 requests to a first visit | Kazakh pages: 12 requests of the site (exactly the limit) + 2 of the host | deviation D-02; requests counted separately by the test; raw numbers in `evidence/live/requests.txt` |
| H-3 | the host redirects `http://` with a 307 of its own before `.htaccess` is reached | HTTPS is enforced; the 301 rule of `.htaccess` is not proved by this check | recorded in `docs/07_security_review.md` §6 |
| H-4 | `Strict-Transport-Security` was absent on the one stylesheet response recorded | none in practice: the browser keeps HSTS per site after the first page | recorded |
| H-5 | `/assets/` answers 403 with a page of `errors.infinityfree.net` | no directory listing (good); the error page is the host's own and takes its styles from a public CDN | recorded; nothing links to `/assets/` |
| H-6 | the host answers repeat visits with 304 | tests that read headers had to switch the browser cache off | test helper changed (`docs/04_test_plan.md`) |
| H-7 | slow FTP (several seconds per file) and occasional slow page loads | the upload was slow; three first-run navigations of the tests timed out at 30 s | navigation timeout of the tests raised to 60 s |
| H-8 | the host keeps technical logs and may show its own security page | outside the site's control | stated in the privacy text of the site |
| H-9 | **the privacy text does not name the cookie.** It says the pages of the site set no cookies (true for the site's own files) and that the host "may show its own security-check page" | a visitor is not told in so many words that the check sets a cookie | the review (`docs/ai/06_evaluation.md`, F15) had promised a clause after measuring. It was **not written**: it would need a new owner confirmation, a rebuild, a new upload and a new release. Left as a known limitation and offered to the owner as a decision |

## 6. Defects found during the launch

| # | What was found | How | Correction |
|---|---|---|---|
| L-1 | T-23 (owner confirmation) failed in the fixture the moment the owner's real confirmation file existed: the fixture copied the real file and so never reached the "no confirmation" state it wanted to test | release run, right after the owner's confirmation | the fixture removes the copied file before the dry run; the intent of the test is unchanged (commit `a0a9034`) |
| L-2 | four deployed tests failed on the first run (wrong hop of the redirect, 304 answers read as missing headers, 30 s timeouts, 14 requests counted on the Kazakh pages) | first run on the public site | corrected in the tests, with the reasons, in `docs/04_test_plan.md`; second run 13 of 13 |
| L-3 | the screenshot manifest recorded status 304 for phone pages, because the browser had cached the same pages from the desktop pass | reading the manifest | the screenshot tool switches the cache off; the pictures were taken again, all statuses 200/404 |
| L-4 | push by SSH refused | first push | pushed over HTTPS (§2, step 3); no key was created or copied |
| L-5 | the record in `docs/07_security_review.md` §7 said that a release archive of `dist/` is attached to the tag; none was created | writing this document | the sentence was corrected; the recovery test (§7) is the real guarantee, and GitHub offers the tag as a source archive |
| L-6 | no defect of the site's own files was found by any live check | — | — |
| L-7 | the tester of M-01 (a friend, laptop, Chrome) saw the host's check page flash for about a second on his first visit and said the site could look broken | manual test, 6 Dec evening | **not fixable on the free plan** (deviation D-01); recorded in the limitations; a paid host or a custom domain would remove it. Two suggestions of the same tester (a photo, an e-mail contact) were not taken because of the owner's privacy decisions (`docs/09`) |

## 7. Recovery test: is the uploaded site the tagged source?

Done on 6 Dec 2026; full record in `evidence/live/recovery.txt`.

1. A fresh clone of tag `v1.0` (nothing else copied); `git log -1` = `78f648c2094aefb83bdb4b6fdd5dfa8e22f382fd`.
2. `SITE_URL=https://bizhans.infinityfreeapp.com node scripts/build.mjs --strict` built 23 HTML files and the assets: 37 files in `dist/`.
3. The SHA-256 of the sorted file-hash list is `3fc9e195bdb4ccffaa1740a7cbeeb077496decc38e5c0b34a3ad55618a55b830`, **equal to the hash recorded when the site was uploaded**, and the two file lists are identical.
4. `tools/verify_live.mjs` showed that the public site serves exactly these files (36 of 36 compared; `.htaccess` not served to visitors).

So the live site can be rebuilt from the tag alone, and the live site is the tag. If the host account were lost, the same two commands and a new free subdomain with `SITE_URL` set would recreate it.

## 8. Private data and secrets scan before the push

| Scan | Scope | Result |
|---|---|---|
| `node scripts/privacy_scan.mjs` (the project's detector, with its own positive controls in T-07) | `dist/`, `content/`, `docs/`, `src/`, `README.md`, `AGENTS.md`, `package.json` — 91 files | no findings |
| the same detector over every file version of every commit, plus patterns for tokens, keys, passwords in URLs, the owner's e-mail address and e-mail addresses at gmail.com and kbtu.kz | 18 commits, 159 distinct file versions | 1 finding: the word `mailto` in `src/app.js` of the first version (commit `e575d3c`, file deleted later); the file contains no address |
| commit identities | all commits | one identity, `Kanat Bizhan <…@users.noreply.github.com>` (GitHub's no-reply address) |

Repeated at the end of the launch, after this document and the evidence were added: the tree scan (`dist/`, `content/`, `docs/`, `src/`, README, AGENTS, `package.json`, `evidence/live/`, `evidence/manual_test/`) read **100 files and found nothing**; the history scan after the final commit read **25 commits, 200 distinct file versions** and again found only the same `mailto` word in the first version of `src/app.js`. The screenshots are pictures of the public pages and were not scanned as text; they contain only what the pages show.
