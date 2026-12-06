# TSIS #01 — Vibe-Coded Personal Website: report

| | |
|---|---|
| Student | Bizhan Kanat (the site shows the name as "Kanat Bizhan") |
| Course | Software Engineering, KBTU — Teacher Supervised Individual Study #01 |
| Public website (HTTPS) | https://bizhans.infinityfreeapp.com — in three languages: https://bizhans.infinityfreeapp.com/kk/ · https://bizhans.infinityfreeapp.com/ru/ · https://bizhans.infinityfreeapp.com/en/ |
| Repository (source, README, AGENTS.md, diagram sources, licences) | https://github.com/shishl0/personal-site |
| Released version | tag `v1.1`, commit `d88809c5f0f1b2a026bf937d7bb12e5f13572fdb` (the build that is live; the first release `v1.0`, commit `78f648c2094aefb83bdb4b6fdd5dfa8e22f382fd`, had the earlier design) |
| Final commit of the repository at submission | the commit tagged `submission`; its id is written in `04_Demo.txt` (after the release commit only documents, tests of the public site, tools and evidence were added; see `docs/08_deployment.md`) |
| Launch date | 6 December 2026 |
| Manual test with another person (M-01) | done on 6 Dec 2026 with one friend on a laptop on release v1.0, before the redesign (all six tasks done, no wrong click); release v1.1 has no human test; M-02 phone, M-03 second browser and M-04 accessibility checklist are **not tested** — see part 09 |
| Vibe-coding platform | Claude Code in the Claude desktop app, model Claude Sonnet 5.5 |
| Hosting | InfinityFree, free plan, free subdomain over HTTPS |
| Other files of the submission | `02_` repository link (above), `03_AI_Evidence.pdf`, `04_Demo.txt` |

## How this report is organised

The assignment has eight assessed tasks. Each has its part below; the parts are the documents of the repository (the number in each title is the number of its file in `docs/`), unchanged except for the page breaks. Order: 01, 02, 03, 04, 06, 09, 07, 05, 08, 11, 10.

| Task | What the assignment asks | Where it is in this report |
|---|---|---|
| T1 | requirements baseline and Agile plan | 01 — Requirements baseline and Agile plan (stories, acceptance criteria AC-01 … AC-30, backlog, change log C-01 … C-13) |
| T2 | content, privacy and ethics | 02 — Content inventory, privacy classification and ethical risk assessment |
| T3 | design, UML, licences | 03 — Software design and UML (sequence, class, architecture, sitemap, wireframes); 05 — Reused components and licences |
| T4 | vibe-coded implementation | the repository (https://github.com/shishl0/personal-site); the first prompt and first output are exchange 02 in `03_AI_Evidence.pdf` and the git tag `first-ai-output`; README and AGENTS.md are in the repository |
| T5 | trilingual experience | 02 (language decisions), 10 — Glossary, `03_AI_Evidence.pdf` exchange 03 (translation review), the live Kazakh-glyph test in 08 |
| T6 | testing, security, quality | 04 — Test plan; 06 — Traceability (generated from the real test run); 09 — Manual user test; 07 — Security review |
| T7 | AI workflow and agentic review | `03_AI_Evidence.pdf` (AI-use record, 8 exchanges, evaluations; exchange 06 is the agentic code review, exchange 08 the redesign done in the main session) |
| T8 | deployment and launch | 08 — Deployment and launch evidence; 11 — Reflection |

## Honesty note

Every number in the test and traceability parts comes from a real run that is saved in `evidence/results/`. Things that were **not** done are written as "not tested" or "not performed", not hidden. The facts about the person come from the owner's own answers; the texts of the site were read and confirmed by the owner (`content/owner_confirmation.json`). The AI exchanges were written and started by the assistant, not typed by the owner; `03_AI_Evidence.pdf` says so.
