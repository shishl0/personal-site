# Exchange 03 — independent review of the Kazakh and Russian text

| Field | Value |
|---|---|
| Tool, model | Claude Code 2.1.335, a fresh Claude Sonnet 5.5 sub-agent with no memory of the drafting run (read-only task) |
| Sent | 6 Dec 2026, 15:00 (+05) — `docs/ai/raw/03_prompt.txt` |
| Answer saved | 6 Dec 2026, 15:06 — `docs/ai/raw/03_response.txt`, byte-for-byte from the agent's own report |
| Purpose | T5: the Kazakh and Russian texts were drafted by an AI; a second pass looks for meaning errors, invented facts, grammar and terminology before the owner reads them |
| Weakness of the exchange | the "ground truth" I gave in the prompt said "build and sell own products" and left out that the owner wrote "хочу стать богатым" (wants to get rich). Finding G1 below comes from that gap in **my** prompt, not from an error of the reviewer. |

The reviewer reported 31 finding IDs (G1–G5, K1–K18, RU1–RU8; K17 and RU6 are one item). Each was checked against the text in `content/*.json` and against the owner's answers before anything was changed. **Nothing from this review was applied without being read first.** The reviewer says itself that it is an AI and that a native reader must confirm the Kazakh; so do I.

## Decisions

| ID | Finding in short | Decision | Reason and evidence |
|---|---|---|---|
| G1 | "become financially successful" is invented | **Rejected** | the owner's answer 8 was "хочу стать богатым и внедрить свои продукты на продажу всем"; the sentence is a softer wording of that answer. Kept, and put on the owner's checklist so the owner decides whether it is published. |
| G2 | English says "Previous high school"; the owner said only "school" (and skipped the question) | **Accepted** | the English draft was more specific than any fact given; changed to "Previous school" and the lead of the education page now says "previous school" in all three languages (the first draft said "my school", which could be read as the current one) |
| G3 | "Building products" listed as a hobby | **Accepted** | the owner named only ethical hacking as an interest; building products is a plan and is already on the plans page. Entry deleted in all three languages. |
| G4 | "Public coursework on GitHub" under "activities outside the classroom" | **Accepted** | coursework is inside the classroom and is already on Projects. Entry deleted in all three languages. |
| G5 | facts not in the ground truth: course name, "as the course asked", "free hosting provider", model name | **Accepted (process)** | all four are true (assignment, course, host, tool), but the owner must still confirm them: added to the owner checklist in `docs/02` |
| K1 | "іс-шара" means an organised event, wrong for "work with 1C" | **Accepted** | heading, lead and description changed to "оқудан тыс қызмет" (unverified Kazakh) |
| K2 | "Оқу жоспарлары" means "curriculum" | **Accepted** | heading changed to "Оқуға қатысты жоспарлар" |
| K3 | "Білімім туралы оқу" is ambiguous | **Accepted** | "Білімім туралы толығырақ" |
| K4 | "болмаса" blurs the sentence about the room checker | **Accepted** | sentence rewritten |
| K5 | "Не жариялайтынын" is ungrammatical, should be "Нені …" | **Corrected** | I judge the form grammatical: an indirect question with "не" and a participle takes the accusative ending on the participle, as in "ол не істейтінін білмеймін". Only the vague "адам туралы" was changed to "иесі туралы". Unverified; the owner reads it. |
| K6 | two different terms for "AI assistant" | **Accepted** | one term everywhere: "бағдарламалауға арналған жасанды интеллект көмекшісі" |
| K7 | suffix after a Latin personal name ("Kanat Bizhan-ның") | **Accepted** | the name no longer carries a case ending in descriptions (colon constructions); suffixes after the abbreviations KBTU, GitHub, 1С remain |
| K8 | "KBTU университеті" is a tautology; "мамандығында" unusual | **Accepted** | "KBTU-да … мамандығы бойынша оқимын" on all pages; h1 gets the dash "Мен — Kanat Bizhan" |
| K9 | "сыныптар" should be "класстар" | **Not applied** | both are in use; unverified either way; left to the owner (listed in `docs/10_glossary.md`) |
| K10 | "өтілген" and "өткен" mixed | **Accepted** | "өткен" everywhere on the subjects page |
| K11 | verdict: keep "жария" | **Accepted** | no change needed; recorded in the glossary |
| K12 | lowercase "issues" in Kazakh text | **Accepted** | «Issues» in quotation marks, as the GitHub tab is named |
| K13 | "cookie-файлдары", "аналитика" | **Accepted** | "cookie файлдарын", "аналитика құралдарын" |
| K14 | colon list ending in "жарияланбайды" reads wrongly | **Accepted** | split into two sentences; Russian got the same fix (RU5) |
| K15 | smaller wording issues in subject texts | **Accepted (partly)** | "шартты операторлар", "көлемдірек", "қарапайым баптау", "Алгоритмдер мен деректер құрылымдары", the lead of the projects page; "сыныптар" not changed (K9) |
| K16 | "Қауіпсіздік" alone can mean physical safety | **Accepted** | "Ақпараттық қауіпсіздік" |
| K17, RU6 | "Instead of titles / вместо званий" is a calque | **Accepted** | "Оның орнына", "Вместо этого", English changed to "Instead, I show projects" |
| K18 | verdicts on the generating run's doubts | **Accepted** | kept: Басты бет, Келесі қадам, Хоббилер, Мәзір, Құпиялылық, студенттік билет нөмірі, Негізгі навигация, Мазмұнға өту; changed only "Қысқаша" to "Қысқаша мәлімет" |
| RU1 | informal "вводишь" while the site says "вы" everywhere else | **Accepted** | "вы вводите …"; a real register error |
| RU2 | "открытый" can mean open source; the page also says "публичный" | **Accepted** | "публичный" everywhere |
| RU3 | "Обращения (issues)" sounds like support tickets | **Accepted** | "Раздел «Issues» в репозитории сайта" |
| RU4 | future "будет" mixed with present "подчиняется" | **Corrected** | the reviewer's own proposal still mixed future and present; I wrote "станет публичным и будет подпадать под правила GitHub" |
| RU5 | "адреса" is ambiguous (e-mail?) | **Accepted** | "домашний адрес", sentence split |
| RU7 | "Коротко" informal; "о человеке"; "Предметы" vs "Дисциплины" | **Accepted (partly)** | "Кратко" and "о владельце" applied. **"Дисциплины" rejected**: "Предметы" is understandable and matches the Kazakh "Пәндер" and the English "Subjects". |
| RU8 | start links and subject lead wording; route items mix grammatical forms | **Accepted (partly)** | "Прочитать о моём образовании", "Посмотреть мои проекты", and the subject lead were changed; the grammatical form of the four route items was left (readable, optional) |

Counts, from the 30 rows above (counted by hand): **accepted 26** (3 of them only partly: K15, RU7, RU8), **corrected 2** (K5, RU4), **rejected 1 row** (G1) **plus one rejected sub-item** ("Дисциплины" in RU7), **not applied 1** (K9). The route-form item of RU8 was also left unchanged.

## What changed in the repository

The edits were made by a script that checks the old value of every key before replacing it (a different old value stops the script). Key count per language went from 138 to 134 (two list items removed in each language). The script was run once; the diff is in the commit "content: apply accepted findings of the AI translation review". After the edits the build passes in strict mode and the full test suite was run again (see `docs/06_traceability.md`).

## What the exchange did not settle

Kazakh quality is still **not confirmed by a native reader**. The owner reads all three languages before publication (E-4 in `docs/02`); the confirmation is recorded in `content/owner_confirmation.json` and the test T-23 stays red until it exists.
