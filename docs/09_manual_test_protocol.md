# 09 — Manual user test with another person (M-01, M-02, M-03)

The assignment asks for manual testing with **at least one person other than the owner**. An AI cannot be that person. This file is the protocol and the record. Until a real person has done the test, the report says "not performed with a human" — nothing is filled in on anyone's behalf.

**Status at submission (6 Dec 2026): NOT PERFORMED with another person.** No record below is filled in; M-01 to M-04 are "not tested". The automated checks that cover the same tasks are in `docs/06_traceability.md` (T-05, T-06, T-11, T-12, T-14, T-15, T-16) and on the public site (deployed T-12, T-15), but they are not a user test and do not replace it.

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

## Record (to be filled by the owner during the test)

| Field | Value |
|---|---|
| Date, time | |
| Tester | Tester 1 (anonymous), age group: |
| Device / OS / browser / screen width | |
| Language chosen first | |
| Task 1 — time, wrong clicks, result | |
| Task 2 — time, wrong clicks, result | |
| Task 3 — time, wrong clicks, result | |
| Task 4 — time, wrong clicks, result | |
| Task 5 — time, wrong clicks, result | |
| Task 6 (phone) — time, wrong clicks, result | |
| Answers to questions 1–3 | |
| Defects found (what, where, severity) | |
| Corrections made (commit) | |

## M-02 and M-03 (own devices)

| Check | Done? | Device and browser | Result |
|---|---|---|---|
| M-02 real phone: layout, menu, no sideways scrolling, Kazakh letters | | | |
| M-03 second browser (Safari or Firefox): all three languages open and look right | | | |
| M-04 NFR-02 checklist: keyboard-only pass (Tab order, visible focus, skip link, menu with Enter and Space) on the home, a list page and the contact page; 400 % browser zoom; text enlarged to 200 % (automated by T-13); screen reader in one language if available | | | |

If a check is not done, the report states "not tested".
