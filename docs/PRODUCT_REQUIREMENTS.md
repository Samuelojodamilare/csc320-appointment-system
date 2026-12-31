# Product Requirements

## 1. Product vision
A simple, reliable appointment scheduling application, with AI-assisted discovery and booking as a planned enhancement.

## 2. Product principles
1. **Correctness first:** availability and booking state come from the database.
2. **Low friction:** clients book in a few clear steps.
3. **Transparent:** show service, provider, duration, date, time and status before confirmation.
4. **Secure by default:** users access only what their role and ownership permit.
5. **AI with boundaries:** AI interprets requests; application code validates and executes actions.

## 3. User stories
Status: **Done** = implemented and exercised in the Day 1 baseline; **Partial**; **Planned**; **Optional** = only if time permits.

### Client
| ID | Requirement | Priority | Status |
|---|---|---|---|
| PR-C01 | Register, sign in and sign out | Must | Done |
| PR-C02 | Browse active services with description, provider, duration and location | Must | Done (after sign-in) |
| PR-C03 | Choose a service; its provider is shown | Must | Done |
| PR-C04 | See available times for a date | Must | Done |
| PR-C05 | Book a slot and see confirmation | Must | Done |
| PR-C06 | View upcoming and past appointments | Must | Done |
| PR-C07 | Cancel an eligible appointment with a reason | Must | Done |
| PR-C08 | Reschedule an eligible appointment | Must | Done |
| PR-C09 | Receive in-app notifications and reminders | Must | Done |
| PR-C10 | Review all details in a separate step before confirming | Must | Done |
| PR-C11 | Update own name and password on a profile page (every role) | Should | Done |

### Provider
| ID | Requirement | Priority | Status |
|---|---|---|---|
| PR-P01 | See today's and coming appointments | Must | Done |
| PR-P02 | Set weekly hours, including several windows a day | Must | Done |
| PR-P03 | Block and reopen whole days | Must | Done |
| PR-P04 | Add services and hide or show them | Must | Done |
| PR-P05 | Edit an existing service | Should | Planned |
| PR-P06 | Cancel or reschedule own appointments | Must | Done |
| PR-P07 | Mark started appointments completed or no-show | Must | Done |

### Admin
| ID | Requirement | Priority | Status |
|---|---|---|---|
| PR-A01 | Access a protected overview | Must | Done |
| PR-A02 | Create users of any role; activate and deactivate accounts | Must | Done |
| PR-A03 | View, search and filter all appointments by status | Must | Done |
| PR-A04 | Filter appointments by date, provider and service | Should | Planned |
| PR-A05 | Cancel, reschedule or close appointments where permitted | Must | Done |
| PR-A06 | Change booking rules | Must | Done |
| PR-A07 | See counts by status and provider | Must | Done (all-time totals, as charts with counts) |
| PR-A08 | Review reminders and the email outbox; run reminders | Must | Done |
| PR-A09 | Limit reports to a date range | Could | Optional |

Services and availability are managed by providers, not admins.

### AI assistant — planned
| ID | Requirement | Priority |
|---|---|---|
| PR-AI01 | Accept a request such as "I need a consultation tomorrow afternoon" | Must |
| PR-AI02 | Ask for missing information | Must |
| PR-AI03 | Use server tools to retrieve services and actual slots | Must |
| PR-AI04 | Present a small set of real options with service, provider, date and time | Must |
| PR-AI05 | Require explicit confirmation before booking | Must |
| PR-AI06 | Revalidate availability at booking time | Must |
| PR-AI07 | Help the client find an upcoming appointment | Could |
| PR-AI08 | Suggest a service from a stated need, without medical or professional claims | Could |

"Must" applies to the assistant once it is started; it is subject to OpenAI access and never takes priority over reliable manual booking.

## 4. Non-functional requirements
- **NFR-01 Performance:** pages are rendered on the server; avoid unnecessary client-side fetching.
- **NFR-02 Responsiveness:** primary workflows work on mobile, tablet and desktop.
- **NFR-03 Security:** role checks on every protected page and server action.
- **NFR-04 Data integrity:** transactions and constraints for booking operations.
- **NFR-05 Accessibility:** labels, keyboard focus, readable contrast and semantic controls.
- **NFR-06 Reliability:** clear errors; failed operations are never reported as successful.
- **NFR-07 Maintainability:** typed modules, reusable components and documented rules.
- **NFR-08 Privacy:** collect only what is needed; do not send unnecessary personal data to the AI provider.

## 5. Acceptance criteria
- All three roles can sign in and are kept out of pages for other roles.
- Availability reflects service duration, provider hours, days off, existing bookings, minimum notice and horizon.
- Simultaneous requests cannot create overlapping active appointments for a provider or a client.
- Clients see and change only their own appointments; providers only those assigned to them.
- AI suggestions match actual availability and cannot bypass confirmation.
- Automated tests cover booking, unavailable slots, double booking, access control, cancellation and rescheduling.
