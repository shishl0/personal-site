# AI-use record

This is the record the assignment asks for: tool and date, prompt summary, output used, problems found, changes made and verification sources, for every AI exchange. The exact prompts and complete answers are in `docs/ai/raw/` and, as one document, in `03_AI_Evidence.pdf`; the evaluations are `docs/ai/01_evaluation.md` … `07_evaluation.md`.

## Tools and how the work was organised

| Item | Fact |
|---|---|
| Platform | **Claude Code** (Anthropic), used in the Claude desktop app, on the owner's own computer. Version numbers below are taken from the `version` field of each agent's own log file. No other vibe-coding platform and no paid subscription was used for this work. |
| Model | **Claude Sonnet 5.5** (`claude-sonnet-5-5`) in the main working session and in every sub-agent; the model name is taken from the log files, not from memory. |
| Main working session | One long Claude Code session (6 Dec 2026). The owner gave the task, answered 15 questions about facts and decisions (what may be published, the major, the year, contacts, languages, whether a project may be shown), and said to go on. The assistant in this session wrote the documents, the content files, the first prompt, the repository scripts and the evaluations. **The owner did not type the prompts of the exchanges below; the assistant wrote them and started them.** The owner's own contribution is the facts, the privacy decisions, the reading and confirmation of the three texts, the hosting account, the FTP password, and the manual test with another person (see `docs/09_manual_test_protocol.md`). |
| The numbered exchanges | Exchanges 01–07 were each run as a **fresh Claude Code sub-agent** that has no memory of the main session and sees only the prompt and a scratch copy of the files. Exchange 08 (the visual redesign of release v1.1) was **not** run that way: it was done in the main session and is marked as such. This is on purpose: a reviewer who shares the author's memory cannot be independent. The prompt was saved before the answer was read; the answer was saved byte for byte from the agent's own log (see "How the answers were saved"). |
| What the assistant does not do | It never sent an e-mail, never entered a password, never bought anything, never published without the owner's permission, and never created the owner's confirmation file. |

## How the answers were saved

The final message of each sub-agent (its "hand-back") was extracted from the agent's JSON log with a small script that copies the text without changing it. The only edits made afterwards are the removal of private-looking example strings (a made-up identifier, a sample grade, a sample street name, made-up probe strings), each marked by an **editor note at the end of the file**; the files that carry such a note are `01_response.txt`, `04_prompt.txt`, `04_response.txt`, `05_response.txt` and `06_response.txt`. The reason: the repository's own privacy test (T-07) scans `docs/` and must stay green, and a detector that is exempted for transcripts would hide the one place where a real leak could sit.

## The exchanges

### Exchange 01 — review of the requirements and the ethics document

| | |
|---|---|
| Tool, date | Claude Code 2.1.335, Claude Sonnet 5.5, sub-agent; sent 6 Dec 2026 14:40 (+05), finished about 14:44 |
| Prompt summary | "Act as a skeptical reviewer; find gaps, contradictions and untestable criteria in requirements v1.0 and the content/privacy/ethics document before any code exists." Read-only, no network. |
| Output used | 14 findings (R1 … R14). 11 accepted, 2 corrected (R2, R4), 1 accepted with one part rejected (R9). |
| Problems found in the output | R2's proposed fix (a confirmation per key) would make the owner confirm hundreds of strings; R9 proposed `aria-expanded` and Escape handling, which need a script the site deliberately does not have. |
| Changes made | Requirements v1.1 (change log C-01 … C-11), one SHA-256 confirmation per content file (AC-19b), the privacy detector (AC-29), measurable accessibility criteria, a hosting-dependence table, the student identifier removed from the repository **and its history** before anything was pushed. |
| Verification sources | The files themselves; `git log -S` (0 matches after the removal); the host's own documentation; fontTools for the Kazakh letters; later automated test T-10 (page weight and request count). |

### Exchange 02 — the first version of the website (the first prompt and the first output)

| | |
|---|---|
| Tool, date | Claude Code 2.1.335, Claude Sonnet 5.5, sub-agent; 6 Dec 2026 14:37 – 14:55 (+05), 43 tool calls |
| Prompt summary | "Generate the first working version from the repository documents; invent no personal fact (use `[[FACT: …]]` placeholders); no dependency; no inline script or style; text only from the content files." The exact text is in `docs/ai/raw/02_prompt.txt`; the output is the git tag `first-ai-output`, with SHA-256 of every file in `02_first_output_sha256.txt`. |
| Output used | The build script with validator and `--strict` gate, language path switching, the `<details>` menu, the CSP-compatible output, the `.htaccess`. |
| Problems found in the output | It built the e-mail address with a 40-line script and a copy button (the owner later published only GitHub: removed); the content template required an `achievements` list (the owner has none: replaced by one sentence); 78 placeholders remained, as designed; the agent had **not** opened any page in a browser. |
| Changes made | Script, button, e-mail keys and CSS removed (C-03); owner facts written into the three content files; layout, focus and contrast checked later by my own browser run and by the tests. |
| Verification sources | I rebuilt the tag in a clean folder: 23 HTML files, 78 placeholders, `--strict` fails, `app.js` has 40 lines, hashes equal to the saved list. |

### Exchange 03 — independent review of the Kazakh and Russian text

| | |
|---|---|
| Tool, date | Claude Code 2.1.335, Claude Sonnet 5.5, sub-agent; sent 6 Dec 2026 15:00 (+05), finished about 15:06 |
| Prompt summary | "Read the Kazakh and Russian text of the site against the owner's facts; find meaning errors, invented facts, grammar and terminology problems." |
| Output used | 31 finding IDs. 26 accepted (3 only in part), 2 corrected, 1 rejected row plus 1 rejected sub-item, 1 not applied. |
| Problems found in the output | Finding G1 came from a gap in **my** prompt (the owner's wish was worded more bluntly than my "ground truth"); one proposed Kazakh form (K5) I judged grammatical; one Russian rewording (RU4) still mixed tenses. |
| Changes made | About 30 value changes in the three content files, made by a script that checks the old value of every key; 138 → 134 keys per language (two list items removed). |
| Verification sources | The content files, the owner's answers, the glossary. **Not confirmed by a native reader yet:** the owner (native Kazakh speaker) reads all three languages before publication. |

### Exchange 04 — the automated test suite

| | |
|---|---|
| Tool, date | Claude Code 2.1.335, Claude Sonnet 5.5, sub-agent; sent 6 Dec 2026 15:01 (+05), about 38 minutes, 79 tool calls |
| Prompt summary | "Write the Vitest suite for `docs/04_test_plan.md` (real Chrome, axe-core), a privacy detector with positive controls, and the owner-confirmation checker; do not touch `content/`, `src/`, `docs/` or the build." |
| Output used | 72 tests in 4 files, helpers, `scripts/privacy_scan.mjs`, `scripts/confirm_content.mjs`. |
| Problems found in the output | Its report and a prompt fixture contained private-looking example strings (masked, with notes); its claim "identical in four runs" was an agent claim — I re-ran the suite myself. `AGENTS.md` was stale (I rewrote it). |
| Changes made | The two evidence files above; `README.md` and `AGENTS.md` rewritten. |
| Verification sources | My own full run (72 tests, 57 passed, 2 failed, 13 skipped); a copy of `dist/` with four injected defects, each caught by a named test. |

### Exchange 05 — debugging the two failing tests

| | |
|---|---|
| Tool, date | Claude Code 2.1.335, Claude Sonnet 5.5, sub-agent; sent 6 Dec 2026 15:43 (+05), about 2.5 minutes |
| Prompt summary | "Find the root cause of two failing tests, classify each, propose the smallest correct fix; do not weaken, skip or delete a test; do not create the owner's confirmation file." |
| Output used | T-07: a document defect (the saved report quotes example values) → mask them, extend the editor note. T-23: expected state, no fix possible for an assistant. |
| Problems found in the output | The report quoted the flagged strings again (a second masking was needed); its "58 passed, 1 failed" was an expectation, not a result. |
| Changes made | Two masked strings; nothing in the tests, the scripts or the content. |
| Verification sources | My own earlier triage (identical); the scan and the single test re-run; later the full run. |

### Exchange 06 — agentic review of the code (requirements, security, accessibility, maintainability)

| | |
|---|---|
| Tool, date | Claude Code 2.1.335, Claude Sonnet 5.5, sub-agent; first start 6 Dec 2026 15:46 (+05), stopped by me at the usage limit and **not used**; the same prompt was sent again at 18:21 and finished at 18:33 (58 tool calls, times from the agent's log) |
| Prompt summary | "Act as an independent, skeptical reviewer of the code against its own requirements on four axes; at most 15 findings with evidence; propose a concrete edit for each." |
| Output used | 15 findings (F1 … F15): 8 accepted, 5 accepted in part, 2 corrected; three proposals rejected in whole or in part (F6, F8, F14) and one replaced by a better rule (F9). |
| Problems found in the output | F6's fix would give false assurance; F9's digit-count rule would flag a browser version string; F8's `lang` markup on proper names is not required by WCAG 3.1.2; the report itself contained made-up probe strings (masked). |
| Changes made | `--ssl-reqd` in the deploy script, HSTS, link rule and `javascript:` check, new tests T-28 and T-29 and an enlarged-text check in T-13, layout fix for 200 % text on a phone, wider privacy scope. |
| Verification sources | Each finding checked by reading the file or running the command; a Chrome probe for the layout (320 and 390 px, 100/150/200 %); full test run after the fixes (77 tests, 63 passed, 1 failed = T-23, 13 skipped). |

### Exchange 07 — refactoring the build script into the modules of the design

| | |
|---|---|
| Tool, date | Claude Code 2.1.335, Claude Sonnet 5.5, sub-agent; sent 6 Dec 2026 18:48 (+05), finished 18:54, 39 tool calls |
| Prompt summary | "Split the 554-line build script into the four modules of the class diagram (and, if justified, a small shared file) without changing any behaviour: the output of `dist/` must be byte-identical, console output and exit codes equal; no dependency; edit nothing else." |
| Output used | `scripts/build.mjs` (72 lines) and five modules in `scripts/build/` (591 lines in total); the agent's list of differences between the diagram and the code. |
| Problems found in the output | None in the code. One difference in the agent's own comparison (a Node stack trace shows new file names, unavoidable). The agent also found a small existing defect (a missing `src/route.svg.html` gives a raw error instead of `BUILD FAILED`) and correctly left it alone. |
| Changes made | The agent's files copied into the repository; class and architecture diagrams redrawn from the real code (the diagram, not the code, was changed to match); `AGENTS.md`, `README.md`, `docs/03_design.md` updated by me. |
| Verification sources | Hashes of `dist/` (with and without `SITE_URL`) recorded by me before the agent started and again after applying its files: equal; the agent's 56-scenario comparison script, rerun by me against the old and the new `scripts/`: 55 equal, one differs only in a stack trace; `tests/content.test.mjs` (38 passed, 1 failed = T-23 as before). |

### Exchange 08 — visual redesign (release v1.1), done in the main session

| | |
|---|---|
| Tool, date | Claude Code, Claude Sonnet 5.5, **main working session** (not a sub-agent); 6 Dec 2026, evening (+05) |
| Prompt summary | The owner asked (in Russian, in chat) whether the design had been checked, and then: "make the design great and upload it". I replied that I would change only styling and markup, add no text and no file, and keep the released v1.0 if the tests were not green in time. |
| Output used | New `src/site.css` (the font block unchanged), new `src/route.svg.html`, the home page markup in `scripts/build/renderer.mjs` (a `hero` wrapper), regenerated wireframes; one test expectation updated (the 404 page background is now the night colour). |
| Problems found in the output | The first screenshots showed the sun cut off on a 1920 px screen and the outer waypoints cut off on a phone; fixed by changing the height of the drawing. One test failed (the 404 page was expected to be light); the test, not the page, was updated because the dark 404 page is the new design. |
| Changes made | See change C-13 in `docs/01_requirements.md`; design tokens and decision D-7 in `docs/03_design.md`; the design line in `AGENTS.md`. |
| Verification sources | Screenshots of 10 views (desktop 1280 and 1920, phone 390, menu open, keyboard focus), viewed by the assistant; the full local suite (axe-core, contrast, focus, tap targets, no sideways scrolling at five widths, 200 % text, request and size limits): 77 tests, 64 passed, 0 failed, 13 skipped; the deployed suite after the upload. No human tested v1.1, and no designer reviewed it. No exact prompt or answer was saved for this exchange (it happened inside the main session). |

## What the AI did not decide

The facts about the person, what is public and what is private, the three texts as published, the hosting, and every submission step are the owner's. The AI wrote the first version of a Kazakh and Russian text, and a second AI reviewed it; **only the owner's reading of the three texts turns them into the owner's statements** (`content/owner_confirmation.json`).
