# Exchange 07 — refactoring: the build script becomes the four modules of the design

| Field | Value |
|---|---|
| Tool, model | Claude Code 2.1.335, a fresh Claude Sonnet 5.5 sub-agent working only in a scratch copy of the project (`refactor_copy`); allowed to change only `scripts/build.mjs` and new files in `scripts/build/` |
| Prompt | `docs/ai/raw/07_prompt.txt`, sent 6 Dec 2026, 18:48 (+05) (`07_prompt_sent_at.txt`) |
| Answer | `docs/ai/raw/07_response.txt`, the agent's report, byte for byte (no editor note: nothing private-looking in it) |
| Duration | 18:48 – 18:54, about 5 minutes, 39 tool calls (from the agent's log) |
| Why | the class diagram of `docs/03_design.md` shows four modules (ContentStore, Validator, Renderer, SiteWriter) but the first AI-generated version, and everything I added to it, lived in one 554-line file. The test of a refactoring is that **nothing a visitor or a test can see changes**, so the prompt made byte-identical output the first requirement. |

## What I asked for, in short

Split `scripts/build.mjs` into `content_store.mjs`, `validator.mjs`, `renderer.mjs`, `site_writer.mjs` (a fifth `shared.mjs` allowed if justified) with `build.mjs` as a thin entry point; no new dependency; `ROOT` found from the script's location (the tests copy `scripts/` into temporary projects); do not touch tests, content, docs, `src/` or `package.json`; record the hash of `dist/` and the console output before and after.

## What the agent claimed, and what I checked myself

| Claim | My check | Result |
|---|---|---|
| `dist/` is byte-identical: `aa619e5e…` for the plain strict build, `ae55175b…` with `SITE_URL=https://example.invalid` | I had recorded both hashes **myself, in the scratch copy, before the agent started** (same command: sorted SHA-256 list of all 37 files, hashed). After copying the agent's files into the repository I built again with and without `SITE_URL` | **confirmed**: `aa619e5e48dec7d546074bcdf98e625753ccdb30d4898ae68077b13a477f8209` and `ae55175b0c1f6559bebda1780c7bdcc181722d6f8975ffa45aa4da772caa1d40`, both equal to my earlier values; `find dist -type f` gives 37 files, as the agent said |
| "55 of 56 recorded scenarios behave identically; the one difference is a stack trace" | I ran the agent's comparison script (`compare.mjs`) a second time, once against a saved copy of the original `scripts/` and once against the new `scripts/` in the repository (56 records each: exit code, stdout, stderr, state of `dist/`) | **confirmed**: only `route_svg_missing` differs, and only in the file names and line numbers of the Node stack trace (`build.mjs:298` before, `build/renderer.mjs:121` after). I did not design this script; I reran it and read the difference. |
| `SITE_URL=http://bad` fails with the same message and exit code 1 | I ran it on the new code | **confirmed**: `BUILD FAILED`, `SITE_URL must look like https://name.example (origin only, no path); got 'http://bad'`, exit 1 |
| `tests/content.test.mjs`: 38 passed, 1 failed (T-23) | I ran it in the repository | **confirmed**: `Tests 1 failed \| 38 passed (39)`; the failure is T-23 (owner confirmation missing), as before |
| privacy scan clean; only node built-ins and local modules imported; line counts 72 + 62 + 100 + 274 + 72 + 11 = 591 | scan run in the repository; line counts from `wc -l`; imports read | **confirmed** (scan: 89 files, no findings; I read the entry point and the headers of three modules) |
| browser tests not run | consistent with the byte-identical output: they read only `dist/`. I still run the whole suite once at the end, for the report | accepted |

## What I accepted, changed and rejected

| Item | Decision | Reason |
|---|---|---|
| The split into four modules plus `shared.mjs` and a 72-line entry point | **Accepted** | `shared.mjs` (project root, `dist/`, languages, `BuildError`) is justified: three or four modules need each of these, and without it they would import constants from each other. |
| The global `BASE` and `abs()` replaced by a `base` parameter passed to `renderAll` and the page renderers | **Accepted after reading** | the only function-level change; a module-level variable cannot cross a module boundary. The hashes with and without `SITE_URL` prove that the output did not change. |
| "The diagram should change, not the code": the code has no `ContentStore.keys`, `readJson`, `Validator.sameKeys`, `safeLinks`, `SiteWriter.copyAssets` or `writeHtaccess`, and the diagram lacks `reader`, `renderAll`, `verifyOutput` and the entry point | **Accepted** | adding code only to match a label would be wrong. `docs/diagrams/class_build.mmd` and `architecture.mmd` were redrawn from what exists; the text above the class diagram in `docs/03_design.md` says so. |
| Proposed wording for `AGENTS.md`, `README.md` and `docs/03_design.md` | **Accepted, applied by me** | the agent was told not to edit these; the changes are mechanical (new paths, the import rule "only node built-ins and each other") |
| `validate()` could be split further (six numbered steps in 75 lines) | **Not done** | readability only; no requirement; every extra change makes the "byte-identical" claim harder to read. Left as a possible next step. |
| The agent preserved a quirk: a missing `src/route.svg.html` gives a raw `ENOENT` stack trace instead of `BUILD FAILED`, because the friendly check in `writeSite` runs after the file is read | **Not fixed, recorded** | fixing it changes behaviour, which this exchange forbade. It is a small defect that exists in the first version too (`first-ai-output`), found by this refactoring. |

## What the exchange did not prove

That the code is *better*: it is smaller per file and matches the design, which a new contributor sees at once, but there is no measurement of maintainability. The browser and accessibility tests were not run by the agent (they cannot change when the output is identical); the full suite is run once more before the release.
