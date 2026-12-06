# Exchange 04 — writing the automated test suite (T6)

| Field | Value |
|---|---|
| Tool, model | Claude Code 2.1.236, a fresh Claude Sonnet 5.5 sub-agent allowed to create `tests/`, `scripts/privacy_scan.mjs`, `scripts/confirm_content.mjs`, `vitest.config.mjs` and the `scripts` part of `package.json`; forbidden to change `content/`, `src/`, `docs/`, `scripts/build.mjs` |
| Prompt | `docs/ai/raw/04_prompt.txt`, sent 6 Dec 2026, 15:01 (+05) |
| Answer | `docs/ai/raw/04_response.txt` (the agent's report, byte for byte, apart from the editor note at its end: two private-looking example strings were removed, see below) |
| Input | `docs/04_test_plan.md` (written before any test existed), `docs/01_requirements.md` v1.1 |
| Duration | about 38 minutes of agent time |

## What came back

72 automated tests in 4 files (`tests/content.test.mjs` 33 + 2, `browser.test.mjs` 16, `a11y.test.mjs` 8, `deployed.test.mjs` 13), helpers, a privacy detector and the owner-confirmation checker. Every title begins with a plan ID and ends with the acceptance-criterion tags, so `scripts/traceability.mjs` can build the traceability table from the real run.

## How I checked the agent's claims

| Claim | Check | Result |
|---|---|---|
| "2 failed, 57 passed, 13 skipped (72 tests); identical in four runs" | I ran `npm run test:report` once myself, after the translation fixes and my own edits to the evidence files | same counts as the agent's four runs: 72 total, 57 passed, 2 failed, 13 skipped (the two failures differ in detail, see the triage below). No flaky test seen. Result files: `evidence/results/run1-vitest-local.json` (the agent's run) and `vitest-local.json` (mine). |
| "the tests can fail" (the agent injected about 17 defects into a copy of `dist/`) | I did my own, smaller check: a copy of `dist/` with four defects (wrong `<html lang>` on `/ru/education/`, an inline `<script>` on `/en/projects/`, a lost `aria-current` on `/kk/plans/`, a `mailto:` link on `/en/contact/`), run with `TEST_DIST=<copy>` | each defect was caught by a named test with the page in the message: T-04, T-06 and T-08, T-27, and T-16 and T-26; T-01 and T-20 also flagged the stale copy. The agent's list of 17 was **not** repeated by me; I rely on my four. |
| "T-22 and the deployed repeats ran only against a local server" | I read `tests/deployed.test.mjs`: skipped without `BASE_URL` | accepted. Nothing in the report claims a test of the real host; those checks are still open (see `docs/07_security_review.md` §6). |
| "AGENTS.md is stale" | I re-read it: it still described `app.js`, an e-mail address and a copy button | **true**; I rewrote `AGENTS.md` and `README.md` (the agent was right to follow `docs/01` v1.1 instead) |
| "kk pages use exactly 12 requests, no margin" | not independently re-measured by me; test T-10 passes in my own run | accepted, and recorded as a risk: any new file on a Kazakh page breaks AC-26 |

## The two failing tests (triage)

| Test | Cause | Class | What I did |
|---|---|---|---|
| T-07 privacy detector, first run | the saved prompt `docs/ai/raw/04_prompt.txt` quoted a made-up, ID-shaped string that the agent was told to use as a test fixture | **evidence/document defect** (the detector worked) | replaced the string by `99X######` in the saved prompt and in the saved response, with an editor note at the end of each |
| T-07, second run (after I saved the agent's report) | the report's description of the detector gave two example values (a sample grade-point value and a sample street name); the detector flags a value in prose | **evidence/document defect** | replaced them by `<number>` and `<name>`, editor note extended; scan clean afterwards |
| T-23 owner confirmation | `content/owner_confirmation.json` does not exist; only the owner may create it after reading the texts | **expected state, not a defect** | left red on purpose; becomes green only when the owner confirms. Not hidden, not skipped, not faked. |

These two failures were then given to a separate agent as exchange 05 (debugging).

## Decisions of the agent that I accepted, with a note

- **Detector "prose mode" for `docs/`**: bare words such as "grades" or "street" are allowed in documents (the policy has to talk about them), values are not. Accepted; the limit is that a document may name a street word without a value.
- **T-16** reads "exactly one GitHub profile link" as one link to `https://github.com/shishl0`; the second GitHub link on the page (the issues of the site's repository) is a different URL and is the safe contact method (FR-10). Accepted.
- **Positive controls** for the detector, the focus-ring check, the font check and the confirmation checker: the tests would otherwise pass even if the checker did nothing. Accepted; this is the most useful part of the suite.

## What the exchange did not cover

Manual tests M-01 … M-03, a real Safari or Firefox, the real host (certificate, `.htaccess`, host cookie) and a keyboard-only and screen-reader pass are not automated. They are recorded as manual or "not tested" in the report; none is claimed.
