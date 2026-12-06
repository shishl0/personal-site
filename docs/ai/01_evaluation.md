# Exchange 01 — AI review of the requirements and the ethics document

| Field | Value |
|---|---|
| Tool, model | Claude Code 2.1.335, a fresh Claude Sonnet 5.5 sub-agent with no memory of the drafting session (read-only task, no network) |
| Sent | 6 Dec 2026, 14:40 (+05) — prompt in `docs/ai/raw/01_prompt.txt` (send time in `01_prompt_sent_at.txt`) |
| Answer | `docs/ai/raw/01_response.txt`, complete. One edit: the private identifier that the reviewer quoted in R1 was replaced by "[ID REDACTED]" and the file ends with an editor note saying so |
| Purpose | T1/T2: find gaps, contradictions and untestable criteria in `docs/01` (v1.0, tag `requirements-v1.0`) and `docs/02` before any code is written |

The reviewer returned 14 findings. Every one was checked against the files before it was accepted; the checks are in the "Checked how" column and in the change log of `docs/01` §9 (C-01 … C-11), which is the record of what was changed.

| ID | Sev. | Finding in short | Decision | How I checked it, and what was done |
|---|---|---|---|---|
| R1 | high | the omitted student ID is printed in clear text in `docs/02`; the repository will be public | **Accepted** | I opened the file: true, the literal was there (and in the E-1 test text). Removed from the tree **and from the git history** (local history rewritten before any push, reflog expired, gc), the quote in the saved response redacted. 0 matches afterwards in the tree and with `git log -S`. The privacy detector (AC-29) was added so that the test, not memory, guards this (C-09). |
| R2 | high | "an unconfirmed claim cannot reach the public site" is wrong, because only `[[FACT]]` placeholders are caught | **Corrected** | The finding is right (a plausible invented sentence without a placeholder passes). The proposed fix, a confirmation record **per key**, would make the owner confirm hundreds of strings one by one. I implemented **one SHA-256 per content file** (AC-19b, `content/owner_confirmation.json`, C-08). |
| R3 | high | "no cookies / nothing external / HTTP redirects" depend on the free host | **Accepted** | Consistent with the host's own documentation, which I read afterwards: the security system sets a JavaScript cookie. NFR-04/05, AC-02, AC-16 and the privacy statement were reworded; a hosting-dependence table (§8) and deviation D-01 were added (C-07). |
| R4 | high | FR-10/FR-11/AC-14/AC-15 contradict `docs/02` about the e-mail address | **Accepted, resolved differently** | The contradiction was real. Instead of splitting AC-14 as proposed, the owner's answer ("only GitHub") removed the e-mail feature and the script entirely (C-03). The finding's second point, that obfuscation is weak against scrapers, became the argument for removing the address. |
| R5 | high | six FRs and three NFRs have no acceptance criterion | **Accepted** | Checked against the v1.0 tag: FR-04, 07, 08, 09, 14, 15 and NFR-05, 06, 09 really had none. AC-20 … AC-28 and a "Verified by" column were added (C-04). |
| R6 | med | iteration 1 cannot produce 23 pages (404 is in iteration 2); "bilingual" for a three-language site | **Accepted** | Checked the backlog: true. Exits changed to 22 and 23 pages; priorities and time-boxes added (C-10). |
| R7 | med | three font faces × three subsets may exceed 12 requests and 200 KB; Kazakh glyph coverage unverified | **Accepted** | The 12-request limit was later **measured**: the Kazakh pages use exactly 12 (test T-10), so the reviewer's worry was justified and the budget has no margin. The glyph check was done with fontTools (all 18 letters present in the shipped faces) and a browser check (T-21). A second font family (Unbounded) was rejected during this work because it lacks the Kazakh letters. |
| R8 | med | AC-09 … AC-12 are not measurable (5 widths, 44 px, "visible focus", skip link text) | **Accepted** | AC-09 … AC-12 rewritten with numbers (C-05); a manual accessibility checklist was added to NFR-02. |
| R9 | med | the menu needs JavaScript; proposed `aria-expanded` and Escape handling | **Accepted in part; one part rejected** | AC-10b (works without JavaScript) was added and the menu is a native `<details>`. **Rejected:** `aria-expanded` and Escape handling, because they would need a script the site deliberately does not have (`<details>` already exposes its state to assistive technology). |
| R10 | med | the classification uses extra classes; the school row never resolves | **Accepted** | Legend public / private / omitted added; every conditional row resolved; the previous school became "omitted" by the owner's answer (C-02). |
| R11 | med | inventory gaps: AI tool and model, privacy and 404 text, links, sample sites, dev tools, favicon | **Accepted** | Rows added to the inventory in `docs/02` §2. |
| R12 | med | detector patterns incomplete for three languages; the detector itself is not tested | **Accepted** | Patterns and a positive control (a fake ID and a fake phone must be flagged) in AC-29 (C-09); implemented in `scripts/privacy_scan.mjs`. |
| R13 | med | no definition of the "independent pass"; FTP sends passwords in clear; no 2FA; E-8 has no requirement | **Accepted** | Independent pass defined in E-04 of `docs/02` (a second AI run with a different prompt, plus the owner's confirmation); FTP over TLS or the File Manager over HTTPS; 2FA on GitHub as an owner action; FR-16 and AC-30 (AI footer) added (C-06). |
| R14 | low | NFR-03 "two clicks" is trivially true; the manual test has no tasks | **Accepted** | NFR-03 made measurable (six tasks, ≤ 60 s, ≤ 1 wrong click), protocol in `docs/09_manual_test_protocol.md` (C-11). |

**Counts:** 14 findings → **11 accepted as proposed or with small changes** (R1, R3, R5, R6, R7, R8, R10, R11, R12, R13, R14), **2 corrected** (R2, R4), **1 accepted with one part rejected** (R9).

## Limits of this exchange

The reviewer said it was unsure about the font versions and about InfinityFree's behaviour; both were verified later by me (Fontsource package versions in `docs/02`; the host's documentation for the security check and the free-subdomain certificate). The review did not find a problem with page weight or the ownership controls; those were tested later and found no further defect in the requirements themselves.
