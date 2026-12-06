# 02 — Content inventory, privacy classification and ethical risk assessment (T2)

Status of facts: the owner decides every personal fact. A value that the owner has not yet confirmed is written in the content files as `[[FACT: …]]`; `npm test` fails while any such placeholder exists (AC-19), so an unconfirmed claim cannot reach the public site.

## 1. Classification of personal details

| Detail | Class | Where it appears | Reason |
|---|---|---|---|
| Name as shown on the site (Kanat Bizhan; in Cyrillic spellings) | **public** | header, home, contact | needed for identity of the page; the owner already uses it in public repositories |
| University (KBTU), major, study year | **public** | education, home | required by the assignment; no sensitive detail |
| Previous high school (name of the school only) | **public if the owner confirms** | education | required by the assignment; city or class/teacher names are omitted |
| Student ID number (shape `NNLNNNNNN`), IIN, passport, date of birth | **omitted** | nowhere | private identifier; the assignment forbids it |
| Home address, exact city district | **omitted** | nowhere | private; the assignment forbids it |
| Phone number, messenger handles | **omitted** | nowhere | private; replaced by one e-mail address |
| Grades, GPA, transcripts, certificates as files | **omitted** | nowhere | the assignment forbids grades and documents; subjects are described, not graded |
| Completed subjects (names, what was learned) | **public** | subjects | the assignment asks for them; descriptions written by the owner |
| Interests, hobbies, achievements, activities | **public if the owner confirms each item** | interests | truthfulness check below |
| Projects and links | **public only when `public: true`** | projects | a repository link is published only after the owner decides the repository may be public |
| Plans | **public** | plans | opinions about the future, no private data |
| E-mail address for contact | **public (dedicated address)** | contact | the owner chooses an address used for this purpose; it is not the university login and not the one used for hosting account recovery |
| Hosting, GitHub and e-mail account passwords, recovery codes | **private** | never in repo or evidence | never stored; typed only by the owner on the provider's page |
| Photograph of the owner | **owner decision** | none by default | not required; if added it needs alt text and a source line |
| Names or photos of other people | **omitted** | nowhere | permission from that person would be needed; none is asked for, so none is published |

## 2. Content inventory (all three languages)

Same inventory for `kk`, `ru`, `en`; the file `content/<lang>.json` holds every text. "Source / owner" is who made the item and who may license it.

| Item | Type | Source | Owner / licence | Languages | Notes |
|---|---|---|---|---|---|
| Page texts (all seven pages, navigation, buttons, status messages, metadata) | text | written by the owner's facts, drafted by an AI assistant, reviewed (see ethics §3) | owner; text is the owner's own | kk, ru, en | machine/AI translation is checked twice (independent pass + owner) |
| Route graphic on the home page | inline SVG drawing | drawn for this site in `src/` | owner (original work) | language-independent (labels are HTML text) | decorative; the same information is a real list |
| Favicon / ridge mark | inline SVG | drawn for this site | owner (original work) | — | no external icon set |
| Onest font (Regular 400, SemiBold 600) | font files | Fontsource 5.3.1 package of the Onest project | SIL Open Font License 1.1, © The Onest Project Authors | kk, ru, en | self-hosted, subsets latin / cyrillic / cyrillic-ext, licence file kept in `assets/fonts/` |
| Source Serif 4 (SemiBold 600) | font files | Fontsource 5.3.1 package of Source Serif | SIL Open Font License 1.1, © Adobe | kk, ru, en | self-hosted, same subsets, licence file kept |
| Photographs | — | none used | — | — | no photograph is published, so no third-party image rights are involved |
| Certificates, documents | — | none published | — | — | omitted by policy |
| Third-party scripts, analytics, CDN | — | none | — | — | NFR-04 |

## 3. Privacy and ethical risk assessment

| # | Topic | Risk | Likelihood / impact | Control | Check |
|---|---|---|---|---|---|
| E-1 | **Oversharing** | the owner or the AI adds a phone, address, ID, grade or a document "to look complete" | medium / high | classification table above is the gate; content review before every release; the site has no upload and no file downloads | test `no private patterns` scans `dist/` for phone-like numbers, the student ID, "@" addresses other than the contact address, "IIN", street words |
| E-2 | **Copyright** | text copied from the sample sites, icons or photos taken from the web, fonts without a licence | medium / medium | all text is original; no images are used except own SVG; fonts are OFL and their licence files are shipped; the three sample sites are used only to study structure, no text or layout is copied | inventory above; `README` lists licences; test checks that the licence files exist |
| E-3 | **False claims** | generated text invents awards, subjects, projects, skills, dates | medium / high | every fact comes from the owner; unknown facts stay as `[[FACT: …]]`; the AI is told not to invent; descriptions of subjects are checked against what the course really covered | placeholder test; owner confirmation in the content checklist (section 4) |
| E-4 | **Bias in generated text** | stereotyped wording about nationality, gender, "ideal student" phrases; Kazakh text that is a literal calque of Russian/English; one language reads better than the others | medium / medium | neutral first-person wording; one glossary for terms; the Kazakh and Russian versions are reviewed by an independent pass and by the owner; text that cannot be verified is removed | recorded review of translations in `docs/ai/` and in the report |
| E-5 | **Account security** | weak or reused password, password pasted into a chat or a file, a token left in the repository, a hosting account taken over | medium / high | the assistant never types passwords or captcha codes: the owner creates the hosting account and enters the password; FTP password is typed by the owner into the terminal and never saved; a unique password and e-mail verification are used; no tokens in the repository; `.gitignore` covers `.env`; secret scan before each push; no login exists on the site, so there is nothing to attack on the visitor side | secret scan test; review in `docs/07_security_review.md` |
| E-6 | **Spam / scraping of the e-mail address** | the public address is harvested | high / low | a dedicated address; the address is not written in the HTML as a ready `mailto:`; it is assembled by a small script, and the plain-text fallback is written as `name (at) domain` | test AC-14/AC-15 |
| E-7 | **Fairness of access** | the site is usable only with a mouse, only in one language, or only on fast networks | medium / medium | NFR-01/02/06/08, keyboard and mobile tests, 200 KB page limit | automated tests |
| E-8 | **AI use disclosure** | the reader believes the code or the text was written without AI | certain / medium | the report and the site footer say that the site was built with an AI coding assistant, name the tool and model, and state what the human decided | AI-use record in the report |

## 4. Content confirmation checklist (owner)

Each row is "confirmed by the owner" before the placeholder is replaced. Until then it is a placeholder and the test fails.

| Page | Facts the owner must confirm |
|---|---|
| home | display name; one-sentence introduction; four waypoints of the route |
| education | major, study year, previous high school (name only) |
| subjects | 6–10 completed subjects and what each really covered |
| interests | hobbies, achievements (with year), extracurricular activities |
| projects | project names, one sentence each, which links may be public |
| plans | study and career plans |
| contact | the e-mail address to publish |

## 5. Safe contact method

One dedicated e-mail address (chosen by the owner), shown on the contact page only. It is rendered by script as a `mailto:` link and is available in the page as the text `name (at) domain` for visitors without JavaScript. There is no contact form, because a form would need a server, input validation, spam protection and storage of visitors' personal data, none of which the site needs.

## 6. Privacy statement (text used in all languages, shortened)

"This site sets no cookies, stores nothing in your browser, has no analytics and loads nothing from other websites. It publishes only what the owner chose to publish: no phone number, address, student number, grades or documents. If you write to the contact address, the message stays with the owner and is deleted when it is no longer needed."
