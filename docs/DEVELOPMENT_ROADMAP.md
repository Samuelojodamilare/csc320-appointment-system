# Development Roadmap — 14 Days

This plan improves and completes the existing application. Each day needs the owner's approval before it starts.

## Approved decisions
1. Keep Next.js, TypeScript, SQLite and the existing authentication and sessions.
2. No Tailwind CSS. Use the existing CSS architecture with Vibrant Premium Lavender tokens.
3. `lucide-react` may be added for icons.
4. Show "Confirmed" in the interface; keep `booked` in the database.
5. Providers control their own services and availability.
6. OpenAI is the preferred AI provider, subject to access and configuration.
7. This is a group project (CSC 320 Software Laboratory — Group 10) with a two-week timeframe.
8. Defects, security and automated tests come before significant UI changes.
9. The landing page, booking interface, Client dashboard, Admin dashboard and Provider dashboard are reviewed as each is completed.
10. Navigation: the public website and Client use the top navigation; Provider and Admin use a sidebar. Provider reuses the Admin sidebar framework with its own links and permissions. The approved Client navigation does not change.
11. The Provider dashboard is completed on Day 8, before the remaining page improvements (approved after Day 7; the original plan had account and shared pages on Day 8).

## Baseline (Day 1)
- Clean install from the lockfile, type check and production build pass.
- 61 HTTP workflow checks passed across all three roles, using a temporary database. These are now part of the repository as `npm run test:workflow`.
- At 360px, page overflow was found on the Admin overview (47px) and Provider availability (10px). The Admin overview also overflows by 3px at 768px.

## Progress

| Day | Status | Result |
|---|---|---|
| 1 | Complete | Baseline recorded and documents reconciled |
| 2 | Complete | D1–D5 fixed; automated test suites added |
| 3 | Complete | 88 unit and database tests and 118 workflow checks pass; D6–D15 fixed |
| 4 | Approved (Checkpoint 1, Revision 2 with refinements) | Design foundation and landing page, revised to the owner's visual reference; 96 unit and database tests and 141 workflow checks pass |
| 5 | Approved (Checkpoint 2) | Booking in three steps with a review step and confirmation; Vibrant Premium Lavender palette and Temora branding across the application; shared account menu in the header; 100 unit and database tests and 160 workflow checks pass |
| 6 | Approved (Checkpoint 3) | Profile page for every role; Client dashboard redesigned; 109 unit and database tests and 174 workflow checks pass |
| 7 | Approved (Checkpoint 4) | Admin dashboard with database figures and charts; collapsible Admin sidebar and small-screen drawer on every Admin page; 111 unit and database tests and 192 workflow checks pass |

## Known issues

| ID | Issue | Severity | Day | Status |
|---|---|---|---|---|
| D1 | A slot gap below 1 minute freezes the app; empty and fractional settings are accepted | High | 2 | **Fixed** |
| D2 | A deactivated provider can be booked through a crafted or stale request | High | 2 | **Fixed** |
| D3 | `.env.local` is not ignored by Git | High | 2 | **Fixed** |
| D4 | The 500-character note limit is not enforced on the server | Medium | 2 | **Fixed** |
| D5 | An impossible date can cause a database error instead of a clear message | Low | 2 | **Fixed** |
| D6 | No limit on login attempts | Medium | 3 | **Fixed** |
| D7 | `CRON_SECRET` falls back to a public default | Medium | 3 | **Fixed** |
| D8 | Utility scripts do not load `.env.local` | Medium | 3 | **Fixed** |
| D9 | New passwords may have only 6 characters | Medium | 3 | **Fixed** |
| D10 | Dashboard counts stop at 5 (Client) and 10 (Provider) | Medium | 3 | **Fixed** |
| D11 | Demo accounts are always listed on the login page and seeded into an empty database | Medium | 3 | **Fixed** |
| D12 | Success and error text is taken from the URL | Low | 3 | **Fixed** |
| D13 | Expired sessions are not removed | Low | 3 | **Fixed** |
| D14 | There is no custom error page | Low | 3 | **Fixed** |
| D15 | Cancellation reasons and account text fields have no server-side length limit | Low | 3 | **Fixed** |
| D16 | Form errors clear typed values (listed as D14 before Day 3) | Medium | 4–9, with each screen | Fixed for login, registration and booking; and the Provider hours, day-off and service forms; open for other forms |
| D17 | Service names, service descriptions and day-off reasons have no server-side length limit | Low | 8 | **Fixed** |
| D18 | Appointment lists stop at 200 records without saying so; older records cannot be reached | High | 8 | **Fixed** |
| D19 | Renaming a service also changed the name on existing appointments | Medium | 8 | **Fixed** (found before release) |
| D20 | A button inside a page section could show "We could not load…" although the action worked, for example Hide service | Medium | 8 | **Fixed** |

D1, D2, D4 and D5 were each reproduced by failing tests before the fix. D3 was verified with `git check-ignore`. D6–D13 and D15 were also reproduced by failing tests before the fix. D17 and D18 have tests for the limits and for reading a list of more than 200 records from end to end. D19 is tested with a database from the previous version. D20 was reproduced in a browser, and a test covers the section component. D14 was checked in a browser; an automated test confirms that error responses reveal no internal details.

## Day-by-day plan

| Day | Focus | Deliverable |
|---|---|---|
| 1 | Baseline and documentation | Install, build, workflow checks, reconciled documents |
| 2 | Tests and critical defects | Test script and core tests; D1–D5 fixed |
| 3 | Security and reliability | D6–D15 addressed, with tests |
| 4 | Design foundation and landing page | Tokens, icons, shared components, shell — **Checkpoint 1** |
| 5 | Booking interface | Date, slot and review steps — **Checkpoint 2** |
| 6 | Client dashboard | Redesigned dashboard — **Checkpoint 3** |
| 7 | Admin dashboard | Sidebar and overview — **Checkpoint 4** |
| 8 | Provider dashboard and pages | Shared staff sidebar with the fold control near the logo; dashboard; separate Availability and Services pages; service editing (PR-P05); D17, D18 — **Checkpoint 5** |
| 9 | Remaining page improvements | Login, register, appointments, details, reschedule, notifications; users, settings, outbox, filters; the observations below; the rest of D16 |
| 10 | AI foundation | OpenAI module, two read-only tools, limits, fake-provider tests |
| 11 | AI interface | Chat, slot cards, hand-off to review, failure states |
| 12 | Regression and accessibility | All roles, 360/768/1280px, keyboard, contrast, fixes; Q1 |
| 13 | Documentation and evidence | New screenshots beside the originals, documentation page, test results |
| 14 | Rehearsal and submission | Demonstration, final fixes, backup |

## Observations to complete in the remaining page improvements
Recorded by the owner when Day 7 was approved.

| ID | Observation | Requirement | Status |
|---|---|---|---|
| O1 | Move the Admin user creation form to its own page or dialog, opened by an Add user button | PR-A02 | Open |
| O2 | Filter appointments by date, provider and service | PR-A04 | Open |
| O3 | Clear way to reset filters, and pagination where lists need it | PR-A03 | Appointment pagination done on Day 8 (D18); the rest open |
| O4 | Date range for the Admin dashboard charts, built with the appointment date filter, if the MVP schedule allows | PR-A09 | Open, optional |
| O5 | Run reminders now shows clear loading, success and failure states | PR-A08 | Open |
| O6 | Complete D16 and D17 | — | D17 done on Day 8; the rest of D16 open |
| O7 | The sidebar fold control stays easy to reach on long pages, near the logo | — | Done on Day 8, for both staff sidebars |

## Outstanding QA observations

| ID | Observation | What is known | Status |
|---|---|---|---|
| Q1 | A Client page (appointment details, 768px) was reported once as 140px too wide during the Day 8 layout checks | The recorded address was `/`, not the appointment. The browser's own "can't reach this page" screen gives exactly the same result (address `/`, 140px at 768px), so the check most likely measured a failed connection, not Temora. Repeated checks of the page passed | Open. Include all Client pages in the full mobile regression on Day 12, at 360, 390, 768 and 1024px, repeated and under load. The layout check now reports a browser error page as such |

## Day 9 workload
Day 9 now holds two original days of page work plus O1–O6, which is more than the other days. The owner decided part of the plan when approving the Day 8 design:

1. **Approved:** the Provider availability and services pages, service editing (PR-P05) and D17 moved to Day 8.
2. **Approved:** pagination of appointment lists is mandatory and is not deferred beyond the MVP. It was built on Day 8 (D18).
3. **Proposed:** keep on Day 9 the appointment list, details, reschedule and notifications; O1, O2, O3, O5; settings and outbox; the rest of D16.
4. **Proposed:** defer first if time runs short, in this order: O4 (optional; already first in "Cut first"), pagination of the users and outbox lists, further restyling of login and registration (they already use the approved design and keep typed values).

Admin user editing is optional and stays unscheduled. Nothing mandatory is removed.

## Review checkpoints
At each checkpoint the owner sees the working screen at 360px and 1280px. Feedback is applied before the next screen. The first five checkpoints are approved. Day 9 starts only after the owner approves its plan.

## Priority if time is short
**Protect:** booking integrity, access control, tests, and usable screens for all three roles.
**Cut first:** report date ranges, admin user editing, then AI polish.

If AI access is unavailable by Day 10, report the assistant as incomplete, use the time for regression and polish, and do not simulate it as real.

## Risks and dependencies

| Risk | Response |
|---|---|
| OpenAI key or budget is unavailable | Confirm by Day 9; test with a fake provider; keep manual booking independent |
| Redesign breaks a workflow | Tests first; one screen at a time |
| Checkpoint feedback is delayed | Continue only with work that does not depend on it |
| Hosting without a persistent disk loses SQLite data | Demonstrate locally or use a host with persistent storage |
| Screenshots become outdated | Capture the new set on Day 13; keep the originals |

## Daily routine
Inspect → plan → change → test → type check → build → update documents → report → wait for approval.
