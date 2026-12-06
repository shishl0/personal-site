# 07 — Security review (T6)

Scope: HTTPS, input handling, secrets, graceful failure, backup and recovery. Every result below is something that was run; sections marked **pending** are filled after the public deployment and are not claimed before.

Review date for sections 1–5: 6 Dec 2026 (before deployment). Reviewer: the owner with the AI coding assistant (Claude Code, Claude Sonnet 5.5). The independent agentic review (exchange 06) is recorded in `03_AI_Evidence.pdf`.

## 1. Attack surface

| Surface | Present? | Why it matters |
|---|---|---|
| Server code (PHP, database) | **No.** Only static files are uploaded. | Nothing to inject into, nothing to patch. |
| Forms or any input from visitors | **No** (FR-10: GitHub is the only contact). | No injection, no spam, no stored personal data of other people. |
| JavaScript shipped to the browser | **No** (change C-03). The build fails if `<script>` appears. | No XSS from own code; the CSP does not need `script-src` exceptions. |
| Cookies, `localStorage`, analytics, third-party requests | **No.** | Nothing to disclose; the build fails on an external URL. |
| Secrets in the site | None: the site holds no key, no token, no e-mail address. | |
| Hosting account, FTP password, GitHub account | **Yes, these are the real risk** (E-05 in `docs/02`). | Taking over either account lets someone change the public site. |

## 2. Input handling

The only "input" is the owner's own content files, which are validated at build time by `scripts/build.mjs`: identical key sets in the three languages, no empty value, no at sign (so no e-mail address can be published by mistake), project links only when `public: true` and an `https://` URL. All text is HTML-escaped by the renderer before it is written. The generated pages are checked again (`verifyOutput`): one `h1`, `lang`, no inline script/style/event handler, no external resource. These checks are covered by automated tests (see `docs/06_traceability.md` for the executed results).

## 3. Secrets and private data scan (run 6 Dec 2026, before the first push)

Commands run in the repository root (tracked files **and the whole history**):

```
git log --all -p -E -i -G'BEGIN [A-Z ]*PRIVATE KEY'                 -> 0 commits
git log --all -p -E -i -G'AKIA[0-9A-Z]{16}'                         -> 0 commits
git log --all -p -E -i -G'ghp_[A-Za-z0-9]{20,}'                     -> 0 commits
git log --all -p -E -i -G'xox[baprs]-[A-Za-z0-9-]+'                 -> 0 commits
git log --all -p -E -i -G'sk-[A-Za-z0-9]{20,}'                      -> 0 commits
git log --all -p -E -i -G'(password|passwd|secret|api[_-]?key|token)\s*[:=]\s*\S{6,}' -> 0 commits
git grep -E '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[a-z]{2,}'           -> 0 matches (no e-mail address anywhere in tracked files)
git grep -E '\b[0-9]{8}\b'                                          -> 0 matches (no 8-digit identifier)
git grep phone pattern                                              -> 0 matches
```

Also scanned: the three untracked files that will be committed (`docs/09_manual_test_protocol.md`, `docs/ai/raw/04_prompt*.txt`) — 0 matches.

**One real finding that was fixed.** The AI review (exchange 01, finding R1) pointed out that `docs/02_content_privacy_ethics.md` contained the owner's student ID as an example of "what must not be published". That would have gone onto a public repository. The literal was removed from the file **and from the git history** (history rewritten locally before any push, reflog expired, `git gc --prune=now`), and the copy of the AI response that quoted it was redacted with an editor's note. After the rewrite a search for the literal in the working tree and with `git log -S` finds 0 matches (verified 6 Dec 2026).

`npm audit` (dev dependencies, run 6 Dec 2026): **0 vulnerabilities**; production dependencies: **0** (there are none).

Controls that remain in force: `.gitignore` excludes `.env*`, `*.pem`, `deploy.local.*`, `node_modules/`, `dist/`, `.claude/`. `scripts/deploy_ftp.sh` asks for the FTP password silently, never writes it to a file or the command line (it goes to `curl` through an anonymous pipe in netrc format) and uses `--ssl`. The assistant never types a password, a captcha or a verification code; the owner creates the accounts.

Before the push, the scan is repeated on the final tree and the result is recorded in `docs/08_deployment.md`.

## 4. HTTPS and security headers (configuration)

`src/htaccess.txt` becomes `dist/.htaccess`:

| Control | Setting | Notes |
|---|---|---|
| HTTPS redirect | `RewriteRule` to `https://` when neither `HTTPS=on` nor `X-Forwarded-Proto: https` | free subdomains have a system-wide certificate; `www.` and sub-subdomains are not covered by it (InfinityFree documentation), so the site uses the plain subdomain only |
| Content-Security-Policy | `default-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'` | possible only because the site has no inline script or style |
| `X-Content-Type-Options` | `nosniff` | |
| `Referrer-Policy` | `no-referrer` | |
| `Permissions-Policy` | camera, microphone, geolocation disabled | |
| Charset | `AddDefaultCharset UTF-8` | Kazakh letters, and a defence against charset sniffing |
| Error document | `ErrorDocument 404 /404.html` | no server banner or stack trace is shown |

Every block is inside `<IfModule>` so that a module missing on the free plan cannot turn the whole site into a 500 error. **Whether the host really applies these directives is not known yet** — free hosts may ignore or override them. The result of the real check is recorded in section 6.

## 5. Graceful failure

| Failure | Behaviour | Evidence |
|---|---|---|
| A page is requested that does not exist | `404.html` with links to `/kk/`, `/ru/`, `/en/` (AC-16) | automated test, and the live check in section 6 |
| A font file does not load | text falls back to system fonts; the page stays readable (the font stack ends in system fonts) | design doc §8 |
| The route drawing does not render, or reduced motion is set | the same four waypoints exist as a text list; the animation is off under `prefers-reduced-motion` | `src/site.css` and the reduced-motion test listed in `docs/06_traceability.md` |
| JavaScript is disabled | no effect — the site has none | `<script>` count 0 (build check) |
| A translation key is missing | the build stops and names the key; a half-translated site can never be generated | AC-18, automated test |
| A fact is missing | `--strict` stops the build while any `[[FACT: …]]` remains | AC-19 |
| The host is down or the account is suspended | the site is unavailable; the repository holds everything needed to rebuild it | section 7 |

## 6. Live-host checks — **pending (after deployment)**

To be filled with real output of `curl -sI`, the browser, and the test suite run against the public address (`BASE_URL`):

- [ ] HTTPS certificate valid, `http://` redirects to `https://`
- [ ] the four security headers present on a page and on a 404 response, or the missing ones recorded as a limitation of the host
- [ ] unknown URL, including a nested one such as `/kk/nothing/here`, returns status 404 with the custom page
- [ ] cookies set by the host's own browser-check (InfinityFree's security system sets a JavaScript cookie named `__test` and may redirect once with `?i=1`): recorded as deviation D-01 from AC-02 and NFR "no cookies", because it is the host's behaviour, not the site's
- [ ] `robots`/crawler behaviour is not tested (not required)

## 7. Backup and recovery

| What | Where it exists | How to recover |
|---|---|---|
| Source (content, templates, scripts, docs) | local git repository **and** the public GitHub repository `shishl0/personal-site` (after the first push, with the owner's permission) | `git clone`, `npm run build -- --strict` |
| Generated site | not stored in git (reproducible) | build again from the tagged commit; a release archive of `dist/` is attached to the tag |
| Hosting account | InfinityFree | create a new free subdomain and upload `dist/` again (FTP script or File Manager); the site is root-relative, so it works on any new subdomain after setting `SITE_URL` |
| GitHub account | GitHub | **owner action: turn on two-factor authentication** (E-05) |

Recovery test: after deployment, the site is rebuilt from a fresh clone of the tagged commit and the file hashes are compared with the uploaded release (result in `docs/08_deployment.md`).

## 8. Residual risks (accepted, with the owner)

1. Host-level controls (headers, HTTPS redirect) may not be applied on the free plan — recorded as a limitation, not hidden.
2. The host's browser-check sets a cookie and needs JavaScript in the visitor's browser; the site cannot turn it off.
3. Link-preview bots (messengers) and validators cannot read the pages because of the same check; search engines are exempt according to the host's documentation.
4. A compromised GitHub or hosting account is the main threat; the mitigation (2FA, unique password) depends on the owner.
