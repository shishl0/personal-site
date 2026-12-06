# Exchange 05 — debugging the two failing tests

| Field | Value |
|---|---|
| Tool, model | Claude Code 2.1.236, a fresh Claude Sonnet 5.5 sub-agent working only in a scratch copy of the project (`debugcopy`); it was told not to touch the original, not to use the network, and not to weaken, skip or delete a test |
| Prompt | `docs/ai/raw/05_prompt.txt`, sent 6 Dec 2026, 15:43 (+05) (`05_prompt_sent_at.txt`). It contained the two failure messages copied from the JSON report of exchange 04 and the project rules (no private-looking strings anywhere, `owner_confirmation.json` only by the owner, raw AI records changed only to remove private-looking strings and then with an editor note) |
| Answer | `docs/ai/raw/05_response.txt`, the agent's report. Two edits by me, both described in the editor note at the end of the file: the sample grade-point value and the sample street name that the agent quoted (ten times in all) were replaced by `GPA: <number>` and `ул. <name>` |
| Input | the failing run of exchange 04, `README.md`, `AGENTS.md` |

## My own diagnosis, made before reading the agent's

I had already triaged both failures myself in exchange 04 (see `docs/ai/04_evaluation.md`, "The two failing tests"): T-07 fails because a saved AI report quotes example values, and T-23 is red because the owner has not confirmed the texts. I read the agent's answer after that, so the comparison below is a real comparison and not a copy.

## What the agent said, and what I checked

| Claim | My check | Result |
|---|---|---|
| T-07 is a **document/evidence defect**: the detector is right, `04_response.txt:86` quotes a grade example and a street example | read line 86 and the detector's rules; the detector's positive control in `tests/content.test.mjs` requires exactly these two shapes to be flagged | **confirmed**, same class as my own |
| Smallest fix: mask the two examples in the raw file and extend the editor note; do not exempt `docs/ai/raw/` from the scan, loosen the regexes or skip T-07 | I agree with the "would NOT do" list: an exemption of the raw folder would hide the one place where a real leaked value would sit | **adopted in full** |
| The proposed masks `GPA: #.#` and `ул. ######` | I did **not** copy them literally. I used `<number>` and `<name>`, which read better in prose and are what the detector's own fixtures use. The result is the same: the scan is clean | **corrected** (cosmetic) |
| T-23 is an **expected state, not a defect**; no assistant can fix it; do not write `owner_confirmation.json`, do not run `confirm_content.mjs --yes`, do not loosen `checkConfirmation` | I agree; this is also project rule AC-19b and it matches what `README.md` and `AGENTS.md` say | **adopted in full**; it stays red until the owner has read the texts and typed the command |
| "I expect the full `npm test` to give 58 passed, 1 failed, 13 skipped" | the agent ran only `tests/content.test.mjs` (34 passed, 1 failed) and said openly that it had **not** run the browser and accessibility files | **an expectation, not a result**. I ran the full suite myself; the real numbers are in `evidence/results/` and in `docs/06_traceability.md`, not these |
| Its report quotes the two example values again (ten times) | scan of the saved report | the report itself re-introduced the strings that T-07 flags, so it needed a **second redaction** before it could be saved. This is a side effect of asking an agent to explain a privacy finding. The prompt of exchange 06 did **not** ask the reviewer to avoid quoting such strings, and the same thing happened there again |

## What I changed because of it

Nothing beyond what I had already decided: the two masked strings in `docs/ai/raw/04_response.txt` (with the editor note), and the saved `05_response.txt` masked in the same way. No test, no script and no content file was changed to make a test green.

## What the exchange did not cover

The agent did not run the browser or accessibility tests, so it says nothing about them. It did not and could not touch T-23. The later failure in exchange 06 (made-up probe strings in the reviewer's report, finding F9) is a repeat of the same mechanism and was handled the same way.
