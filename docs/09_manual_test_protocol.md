# 09 — Manual user test with another person (M-01, M-02, M-03)

The assignment asks for manual testing with **at least one person other than the owner**. An AI cannot be that person. This file is the protocol and the record. The record is filled only with what a real person did and said — nothing is filled in on anyone's behalf.

**Which version was tested: M-01 was done on release v1.0 (the first design). The redesign of release v1.1 (change C-13) came afterwards; no person has tested v1.1. The tasks and the menu did not change in v1.1, but that is the assistant's statement, not a test result.**

**Status at submission (6 Dec 2026): M-01 PERFORMED with one person other than the owner ("Tester 1", a friend, on a laptop); M-02, M-03 and M-04 NOT TESTED.** The record below was filled **by the owner from what the tester did and said and was handed to the assistant as text**; the assistant did not watch the test and did not measure the times, so they are the owner's report, not independent measurements. The tester used a laptop, so the phone menu (task 6 as written, AC-10) and a real phone (M-02) were **not** tested by a person; the phone menu was only walked through by the assistant (last section, not a user test). The automated checks that cover the same tasks are in `docs/06_traceability.md` and on the public site (deployed T-12, T-15); they are not a user test.

## Rules for the tester (read aloud, 30 seconds)

- This tests the website, not you. There are no wrong answers.
- Use your own phone or computer. The owner does not touch it and does not help during the tasks (he may only write down what you do).
- Nothing about you is stored: no name, no photo, no screen recording. The record below has only "Tester 1", age group, device and browser. The tester's name is published only if the tester says yes.
- You can stop at any time.

## Setup

Open the public address of the site on the tester's device (the address is in `04_Demo.txt`). Note the device, operating system, browser and screen width in the record. The owner starts a stopwatch for each task.

## Tasks (NFR-03: each task done in ≤ 60 seconds with ≤ 1 wrong click)

| # | Task read to the tester | Success means | Related requirement |
|---|---|---|---|
| 1 | "Open the site and choose the language you read best." | the tester is on a `/kk/`, `/ru/` or `/en/` page | FR-01, US-01 |
| 2 | "Find out what the owner studies and when he started." | the tester names the major and the year (Information Systems, 2024) | FR-05, US-03 |
| 3 | "Switch the page to another language, without going back to the start." | the same page opens in another language | FR-03, US-02 |
| 4 | "Find a project that the owner has made and open it." | a GitHub project page opens | FR-08 |
| 5 | "Find how you could contact the owner." | the tester finds the GitHub contact | FR-10, US-06 |
| 6 | (phone only) "Open the menu and go to Plans." | the Plans page opens | AC-10 |

After the tasks ask three questions and write the answers down in the tester's words:
1. Was anything confusing, slow or hard to read (text size, colours, language, menu)?
2. Did any letter look wrong or missing (Kazakh letters such as Ә, Қ, Ү, Ө)?
3. Would you change anything?

## Record (filled by the owner, 6 Dec 2026)

| Field | Value |
|---|---|
| Date, time | 6 Dec 2026, evening, **after the site went online at about 20:05** (the owner chose "today after 20:10"; the exact time was not written down — the first note said "~17:40", which cannot be right because the site did not exist then, and was corrected by the owner) |
| Tester | Tester 1 (anonymous), age group 20–25 (exact age withheld on purpose) |
| Device / OS / browser / screen width | laptop / Windows 11 / Google Chrome / 1920 × 1080 |
| Language chosen first | Russian |
| Task 1 — time, wrong clicks, result | 3 s, 0, done |
| Task 2 — time, wrong clicks, result | 4 s, 0, done (major and year found) |
| Task 3 — time, wrong clicks, result | 2 s, 0, done |
| Task 4 — time, wrong clicks, result | 5 s, 0, done |
| Task 5 — time, wrong clicks, result | 3 s, 0, done |
| Task 6 (phone) — time, wrong clicks, result | 3 s, 0, done — **on the laptop's side navigation, not on the phone menu** (so this is not the AC-10 phone-menu check) |
| Answers to questions 1–3 | see below, in the tester's words (translated from Russian) |
| Defects found (what, where, severity) | D-M1, see below |
| Corrections made (commit) | none (the one defect comes from the free host; the two suggestions contradict earlier decisions of the owner) |

**NFR-03 (each task ≤ 60 s, ≤ 1 wrong click):** met in this one test: longest task 5 s, no wrong click, six of six done. One tester on one laptop is a small sample and says nothing about phones or slow connections.

**The tester's answers, translated from Russian** (the original text as received is saved unchanged in `evidence/manual_test/M-01_record_as_received_ru.txt`):
1. *Anything confusing, slow or hard to read?* "No, everything reads fine. The font is large, the contrast is fine. The menu is visible at once at the top, all items are clear. The only thing: on the first visit a page of the host, InfinityFree, flashes for a second and then your site comes. If you did not know, you could think the site is broken." (On a 1920 px screen the navigation is the column **on the left**, not at the top; recorded in the tester's words.)
2. *Any wrong or missing letters (Ә, Қ, Ү, Ө)?* "No, everything is there. I switched to Kazakh: Қ, ә, Ө, ү, Ұ, Ғ, Ң — all letters visible, no boxes, nothing missing."
3. *What would you change?* "The site works, I found everything fast. If I nitpick, it would be nicer with a photo or some visual on the home page, now it is pure text. On the contact page there is only GitHub; maybe add Telegram or e-mail. As for navigation, no problems at all, it is intuitive."

**What was done with the findings**

| ID | Finding | Severity | Decision |
|---|---|---|---|
| D-M1 | on a first visit the host's own check page (a script page of InfinityFree) shows for about a second before the site, so the site can look broken | medium for a first-time visitor, low otherwise | **not fixable on the free plan**; this is deviation D-01 / D-02, now confirmed by a person and not only by tools. Listed in the limitations of `04_Demo.txt` and `docs/08_deployment.md` (H-1). A paid host or a custom domain would remove it |
| S-M1 | add a photo or a visual to the home page | suggestion | **not done**: the owner decided that no photograph is published (`docs/02`, "no photo"); the home page already has the drawn route |
| S-M2 | add Telegram or e-mail as contact | suggestion | **not done**: the owner decided "only GitHub" (`docs/02`, change C-03) so that no private contact detail is published |

## M-02 and M-03 (own devices)

| Check | Done? | Device and browser | Result |
|---|---|---|---|
| M-02 real phone: layout, menu, no sideways scrolling, Kazakh letters | **no — not tested** | the tester used a laptop; the phone layout was only checked in Chrome's phone-size window by the automated tests and by the assistant | — |
| M-03 second browser (Safari or Firefox): all three languages open and look right | **no — not tested** | Chrome only (the tester used Chrome on Windows 11 and the tests use Chrome on macOS) | — |
| M-04 NFR-02 checklist: keyboard-only pass (Tab order, visible focus, skip link, menu with Enter and Space) on the home, a list page and the contact page; 400 % browser zoom; text enlarged to 200 % (automated by T-13); screen reader in one language if available | **no — not tested** | — | — |

If a check is not done, the report states "not tested".

## AI walkthrough of the six tasks (6 Dec 2026, about 20:50 +05) — NOT a user test

Who: the assistant (Claude, driven through the in-app browser of the Claude desktop app), on the public site https://bizhans.infinityfreeapp.com. It knew the site, the tasks and the expected answers in advance, which a real tester does not. What it can show: that each task **can** be done with the visible controls in the stated number of actions on the real host. What it cannot show: how long a stranger needs, what confuses a person, or how the site reads to a Kazakh, Russian or English speaker. Times were **not measured** (no stopwatch; each task was one or two actions, so no claim about the 60 s limit of NFR-03 is made).

| # | Task | Window | What was done (actions) | Wrong clicks | Result |
|---|---|---|---|---|---|
| 1 | choose a language | `/` | clicked "English" (1 click) | 0 | `/en/` opened, `<html lang>` English |
| 2 | find the major and the start year | desktop 1280 × 800 | clicked "Education" in the side navigation (1 click) | 0 | the page shows "Information Systems" and "Enrolled 2024" (and "Previous school: Not published — my own decision.") |
| 3 | switch this page to another language | desktop | clicked "Қазақша" in the language selector (1 click) | 0 | `/kk/education/` opened: the same page in Kazakh, the selector shows the other two languages as links |
| 4 | find a project and open it | desktop | clicked "Жобалар" (Projects), then the project "Smart Campus Room Availability Checker" (2 clicks) | 0 | the GitHub page of the repository `shishl0/smart-campus-checker` opened **in the same tab**; the browser's Back button returned to the site |
| 5 | find how to contact the owner | desktop | clicked "Байланыс" (Contact) (1 click) | 0 | the page offers one GitHub profile link, a link to the issues of the site's repository, and the privacy statement; no e-mail address or phone number |
| 6 | (phone) open the menu and go to Plans | phone size 375 × 812 | tapped "Menu", then "Plans" (2 taps) | 0 | the menu listed all seven links; `/en/plans/` opened |

Answers to the three questions, as an AI and therefore only about what could be seen in text and screenshots: (1) nothing was unclear or hard to read in the pages and screenshots viewed; the menu button is large and the open menu lists the seven links. (2) the Kazakh letters Ә, Қ, Ү, Ғ were drawn correctly in the screenshots viewed (the deployed test T-21 checks the fonts on every Kazakh page). (3) no change proposed for the tasks.

Observations (not defects of the requirements, recorded so nothing is hidden):
- The first visit in a fresh browser ends on an address with `?i=1`: that is the host's browser check (D-01), visible in the address bar.
- External project links open in the **same tab**, so a visitor leaves the site; Back returns. Nothing in the requirements says "new tab" (and the site has no JavaScript to do it differently; `target="_blank"` was not chosen).
- A first attempt to click the "Education" link by reference failed while the browser pane was still phone-sized: the desktop navigation is hidden there and the same link is inside the closed menu. This is the designed phone layout and a limit of the testing tool, not a defect; no click was sent.
- Not checked in this walkthrough: keyboard-only use, 400 % zoom and a screen reader (M-04), a real phone (M-02), a second browser engine (M-03).

