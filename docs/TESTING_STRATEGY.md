# Testing Strategy

## 1. Objectives
Verify that booking workflows are correct, secure and usable, focusing on access control, slot calculation, overlapping bookings and, later, the AI hand-off.

## 2. Current state
| Command | What it does | Result on Day 8 |
|---|---|---|
| `npm test` | 138 unit, database and script tests, including races between separate processes | 138 passed, 0 failed, 0 skipped |
| `npm run test:workflow` | Builds the app, then runs 245 checks through real forms and different configurations | 245 passed, 0 failed, 0 skipped |
| `npm run typecheck` | TypeScript check | Passed |

- The runner reports 249 for the workflow suite, because it also counts the four enclosing tests.
- The workflow suite keeps all 61 Day 1 baseline checks. Since Day 5 the booking ones pass through the review step; what they assert is unchanged.
- The [documentation page](documentation-page/index.html) reports 22 earlier scenarios as passed. That script is not in the repository, so those results cannot be reproduced from it.

## 3. Approach
- **Unit and domain tests:** Node's built-in test runner; no new dependency.
- **Workflow tests:** real forms submitted to a running build.
- **Manual UI tests:** all roles on desktop and mobile.
- **AI tests:** a fake provider for repeatable results, then a few live checks.

Tests always use a temporary database. `tests/helpers/register.mjs` sets `DATABASE_PATH` for every test process and deletes the file afterwards, so `data/app.db` is never opened. It also fixes the other settings, so your own `.env.local` cannot change the results. The script tests run in temporary folders.

- `tests/unit/` tests the code in `src/lib` with a fixed clock. Race tests use the real clock and separate processes.
- `tests/workflow/` tests a running production build. The suite rebuilds `.next`, so stop any `npm start` server first and restart it afterwards.
- `tests/helpers/` holds shared fixtures, a small form-submitting browser and the server starter.
- Running the tests needs Node.js 22.15 or newer; the application itself needs 22.13.

For each defect, write a failing test first, then fix the code. Do not weaken or skip a test to make it pass.

## 4. Test cases
**Pass** = covered by an automated test that passes; **Fails** = known defect; **Planned** = feature not built.

| ID | Scenario | Expected result | Status |
|---|---|---|---|
| AUTH-01 | Register with valid details | Client account created | Pass |
| AUTH-02 | Register with an existing email | Refused | Pass |
| AUTH-03 | User opens a page for another role | Redirected | Pass |
| AUTH-04 | Wrong password | Refused with a general message | Pass |
| AUTH-05 | Deactivated account | Session ended and login refused | Pass |
| AUTH-06 | Log out | Old session no longer works | Pass |
| AUTH-07 | Repeated failed logins | Paused for 15 minutes, for existing and unknown emails | Pass (D6 fixed) |
| AUTH-08 | New password of 7 characters; existing user with 6 | Refused; existing user can still log in | Pass (D9 fixed) |
| AUTH-09 | Name, email, password, specialty or location over its limit | Refused; exact limit accepted | Pass (D15 fixed) |
| AUTH-10 | Expired session | Not accepted; deleted at the next login | Pass (D13 fixed) |
| SEC-01 | Crafted link containing a message | Nothing shown | Pass (D12 fixed) |
| SEC-02 | App outside demo mode | No demo accounts or credentials; configured admin can log in | Pass (D11 fixed) |
| SEC-03 | Unexpected server error | Error response without internal details | Pass (D14 fixed) |
| AUTH-11 | Visitor picks a time, then logs in or registers | Returns to the chosen service and day | Pass |
| AUTH-12 | Failed login or registration | Typed details kept; passwords never returned | Pass (D16, these forms) |
| SEC-04 | Login link with an outside or unknown return address | Ignored | Pass |
| PUB-01 | Landing page | Shows only active services and real free times; no client details; works with no services; no time is preselected, and a chosen time survives logging in | Pass |
| SVC-01 | Provider adds a service | Visible to clients | Pass |
| SVC-02 | Provider hides a service | Not offered | Pass |
| SVC-03 | Client submits a provider action | Rejected | Pass |
| SVC-04 | Provider edits a service | Saved; clients see it; booked appointments keep their times | Pass |
| SVC-05 | Name, description or length outside the limits | Refused; typed values kept | Pass (D17 fixed) |
| SVC-06 | Edit another provider's service | Page not found; nothing changes | Pass |
| SVC-07 | Rename a service | Existing appointments keep the old name in lists, search, details and reminders; new bookings use the new one | Pass (D19 fixed) |
| DATA-01 | Open a database from the previous version | Upgraded in place; every record kept; opening it again changes nothing | Pass |
| AV-01 | Slot within working hours, including a second window | Offered | Pass |
| AV-02 | Slot outside working hours | Refused | Pass |
| AV-03 | Day off | No slots; reopening restores them | Pass |
| AV-04 | Overlapping working hours | Refused | Pass |
| AV-05 | Block a day that has confirmed appointments | Warning with their number first; after confirming, blocked for new bookings; nothing cancelled; the appointments are listed | Pass |
| AV-06 | Reason over 200 characters, or the same day twice | Refused | Pass (D17 fixed) |
| AV-07 | Remove working hours that hold confirmed appointments | Same warning; the appointments stay confirmed | Pass |
| AV-08 | Another booking arrives while the warning is open | The warning is shown again with it | Pass |
| AV-09 | Block a past day | Refused | Pass |
| BOOK-01 | Client books an available slot | Saved as `booked` | Pass |
| BOOK-02 | Past date or beyond the horizon | Refused | Pass |
| BOOK-03 | Hidden service booked directly | Refused | Pass |
| BOOK-04 | Two clients book the same slot at once | Only one succeeds | Pass |
| BOOK-05 | Client double-books themselves with another provider | Refused | Pass |
| BOOK-06 | View another client's appointment | Not found | Pass |
| BOOK-07 | Cancel an eligible booking with a reason | Status `cancelled`; slot freed | Pass |
| BOOK-12 | Cancellation reason over 500 characters | Refused; appointment unchanged | Pass (D15 fixed) |
| BOOK-08 | Client cancels inside the cutoff | Refused | Pass |
| BOOK-09 | Deactivated provider booked directly | Refused | Pass (D2 fixed) |
| BOOK-10 | Note over 500 characters sent directly | Refused | Pass (D4 fixed) |
| BOOK-11 | Impossible date sent directly | Clear message | Pass (D5 fixed) |
| BOOK-13 | Choose a time | Review shows the details; nothing saved until confirmed; confirmation shown once | Pass |
| BOOK-14 | Time taken while reviewing | Returned to refreshed times; note kept, and only in the same browser | Pass (D16, this form) |
| BOOK-15 | Session ends before confirming | Log in, then back to the chosen time | Pass |
| RES-01 | Reschedule to a free slot | Moved and logged | Pass |
| RES-02 | Reschedule to a taken slot | Refused; original unchanged | Pass |
| CLOSE-01 | Provider closes a started appointment | Status updated | Pass |
| CLOSE-02 | Close before the start time | Refused | Pass |
| CLOSE-03 | Record an outcome from the dashboard | A dialog names the appointment and says it is final; returns to the dashboard | Pass |
| CLOSE-04 | Change a recorded outcome, or record one as a client | Refused | Pass |
| LIST-01 | More than 200 appointments | Every record is reached once; search and status kept between pages | Pass (D18 fixed) |
| LIST-02 | Page number that does not exist | The nearest real page opens | Pass |
| REM-01 | Run reminders twice | Each sent once | Pass |
| REM-02 | Reminder endpoint without the secret | `401` | Pass |
| REM-03 | Endpoint with no safe secret configured | `503` for every request | Pass (D7 fixed) |
| REM-04 | Scripts with settings in `.env.local` | Settings used; terminal values win | Pass (D8 fixed) |
| DASH-01 | 12 upcoming appointments | Client and Provider counts show 12 | Pass (D10 fixed) |
| DASH-02 | Client dashboard | Own appointments only, in order; counts match the database | Pass |
| DASH-03 | New client's dashboard | Zero counts and a route to booking | Pass |
| DASH-04 | Appointments cannot be loaded | That section shows an error with Try again; the rest works | Pass (checked by hand) |
| PROF-01 | Change name, sending another email and role | Only the name changes, for each role | Pass |
| PROF-02 | Change password | Needs the current one; other devices logged out | Pass |
| DASH-05 | Admin overview | Figures and charts match the database and each other; every link opens | Pass |
| DASH-06 | Admin overview with no appointments, no providers, or many providers | Helpful empty states; extra providers folded | Pass (checked by hand) |
| DASH-07 | Provider dashboard | Figures match the database; Waiting for an outcome is defined as for admins | Pass |
| DASH-08 | Today with completed, cancelled, unmarked, current and coming appointments | All shown in order; only one is "next" | Pass |
| DASH-09 | Choose one of the next seven days | That day's appointments, or why there are none | Pass |
| DASH-10 | Provider with no hours or services, or a day off today | Helpful empty states | Pass (checked by hand) |
| ADMIN-01 | View all appointments | All clients shown | Pass |
| ADMIN-02 | Add a provider | Provider can log in | Pass |
| ADMIN-03 | Change the cutoff | Applied to clients | Pass |
| ADMIN-04 | Save a zero, empty or fractional slot gap | Refused; app stays responsive | Pass (D1 fixed) |
| AI-01 | Request without a service | Assistant asks | Planned |
| AI-02 | Assistant recommends a slot | Slot exists in the slot engine | Planned |
| AI-03 | Client has not confirmed | No appointment created | Planned |
| AI-04 | Slot taken after recommendation | Safe failure with refreshed options | Planned |
| AI-05 | OpenAI unavailable or not configured | Manual booking still works | Planned |

## 5. UI acceptance

| ID | Scenario | Expected result |
|---|---|---|
| UI-01 | 360, 768 and 1280px | No page overflow or clipped controls |
| UI-02 | Keyboard only | Visible focus; dialogs close with Escape and return focus |
| UI-09 | Account menu, each role | Opens with click, Enter or Down arrow; arrows, Home and End move; Escape, outside click or an action closes it; focus returns to the button |
| UI-03 | Controls and status badges | Consistent tokens, text labels and readable contrast |
| UI-04 | Loading, empty and error states | Clear message and recovery |
| UI-05 | Rapid clicks on Confirm booking | One appointment |
| UI-06 | Change service or date after choosing a time | Old selection cleared |
| UI-07 | Review of the four checkpoint screens | Approved before roll-out |
| UI-08 | AI chat asks to book without the button | No write |
| UI-10 | Submit a form inside a page section | The section stays; no false error (D20) |
| UI-11 | All Client pages at 360, 390, 768 and 1024px, repeated and under load | No horizontal overflow (Q1; Day 12) |

Day 1 result for UI-01: fails on the Admin overview (47px at 360px, 3px at 768px) and Provider availability (10px at 360px). All other pages passed.

## 6. Release gate
Do not submit if authentication, booking, ownership checks or double-booking protection are broken. Type check, tests and build must pass. Record any known limitation in the project report.
