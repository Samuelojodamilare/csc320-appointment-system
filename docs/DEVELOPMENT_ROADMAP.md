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
9. The landing page, booking interface, Client dashboard and Admin dashboard are reviewed as each is completed.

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
| D16 | Form errors clear typed values (listed as D14 before Day 3) | Medium | 4–9, with each screen | Fixed for login, registration and booking; open for other forms |
| D17 | Service names, service descriptions and day-off reasons have no server-side length limit | Low | 9, with service editing | Open |

D1, D2, D4 and D5 were each reproduced by failing tests before the fix. D3 was verified with `git check-ignore`. D6–D13 and D15 were also reproduced by failing tests before the fix. D14 was checked in a browser; an automated test confirms that error responses reveal no internal details.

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
| 8 | Roll-out: account, Client and shared pages | Login, register, appointments, details, reschedule, notifications |
| 9 | Roll-out: Provider and Admin pages | Availability, service editing, users, settings, outbox, filters |
| 10 | AI foundation | OpenAI module, two read-only tools, limits, fake-provider tests |
| 11 | AI interface | Chat, slot cards, hand-off to review, failure states |
| 12 | Regression and accessibility | All roles, 360/768/1280px, keyboard, contrast, fixes |
| 13 | Documentation and evidence | New screenshots beside the originals, documentation page, test results |
| 14 | Rehearsal and submission | Demonstration, final fixes, backup |

## Review checkpoints
At each checkpoint the owner sees the working screen at 360px and 1280px. Feedback is applied before the next screen. Days 8 and 9 start only after all four checkpoints are approved.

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
