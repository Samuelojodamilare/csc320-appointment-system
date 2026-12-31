# Page Specifications — Vibrant Premium Lavender

Routes are those of the existing application. "Current" is what works today; "Planned" is approved work that keeps the current behaviour. Every page handles loading, empty, error, success and permission states as relevant, and shows only working controls.

## Shared shells
- **Client, current:** one top bar. From 1024px it has the logo and organisation name on the left, the role's links in the centre and the account menu on the right. Below 1024px a labelled menu holds the links, notifications and log out.
- **Account menu** (`AccountMenu.tsx`): initials, name and an unread dot; opens to name, email, role, My profile, Notifications with its count, and Log out. The small-screen menu has the same three actions.
- **Planned, public and Client:** top navigation with a mobile menu and current-page indicator.
- **Provider and Admin, current:** the same sidebar with the links of the role, on every page they open, including appointments, notifications and profile. From 1024px it can be folded to icons with the control beside the logo (below it when folded), which stays in view on long pages; the choice is remembered in the browser (`temora_sidebar` cookie, a display preference only). The top bar keeps the organisation name and the account menu. Below 1024px a labelled menu opens a drawer with the same links, My profile, Notifications and Log out.

| Role | Navigation |
|---|---|
| Client | Dashboard, Book appointment, My appointments |
| Provider | Today, Appointments, Availability, Services |
| Admin | Overview, All appointments, Users, Reminders & emails, Settings |

## Public pages
| Route | Current | Planned |
|---|---|---|
| `/` | Two-tone hero; interactive preview where the visitor picks a service, day and time from live availability and continues to `/book`; services with icons and next free time; three steps; changes and reminders; staff section; signed-in users go to the dashboard | Approved (Checkpoint 1); the standard for later pages. [Visual reference](design-references/landing-page-reference.png) for this and later pages |
| `/register` | Name, email, optional phone, password and confirmation | Error beside each field |
| `/login` | Email, password and, in demo mode only, the demo account list | Inline errors |

## Client pages
| Route | Current | Planned |
|---|---|---|
| `/dashboard` | Welcome with the booking action; counts of upcoming, completed and cancelled appointments that open the matching list; the next appointment with date tile, provider, place, how soon it is, View and Reschedule; the four after it; the six latest notifications, shortened to two lines; each opens in full on the notifications page. Empty, loading and error states per section | Approved (Checkpoint 3) |
| `/book` | Step 1: service cards with icon, provider, place and next free time | Approved (Checkpoint 2) |
| `/book?service=…&date=…` | Step 2: five-week calendar with free counts, times grouped by morning, afternoon and evening, and a summary that follows the choice. No time is preselected, and times are locked while another day loads. `page=N` turns the calendar when the booking limit reaches past five weeks | Approved (Checkpoint 2) |
| `/book?service=…&date=…&time=…` | Step 3: review with service, provider, date, time, length, place and optional note, what happens next, then Confirm booking. Opens only if the time is free | Approved (Checkpoint 2) |

A taken slot returns the client to refreshed times with an explanation. The note is kept when the client changes the service or time (`draft=<id>`, see `src/lib/notice.ts`). Confirmation is shown once at the top of `/appointments/[id]`, with the reference.

## Provider pages
| Route | Current | Planned |
|---|---|---|
| `/dashboard` | Welcome with what is left today; counts of today, upcoming, waiting for an outcome and services offered, each opening its list; today's schedule in time order with every status, a line at the present time and the current or next appointment highlighted; a queue of finished appointments with Completed and No-show buttons, each asking for confirmation; the next seven days as cards. The page refreshes itself every minute while it is visible. `?day=YYYY-MM-DD` (one of the seven days) lists that day's appointments; otherwise the next four are shown; summaries of working hours and services. Empty, day-off, loading and error states per section | Approved (Checkpoint 5) |
| `/provider/availability` | Weekly hours grouped by day with breaks between them, add and remove; block a day with an optional reason, reopen it; confirmed appointments still on a blocked day are listed with links. Blocking a day or removing hours that hold confirmed appointments first opens a warning with their number and details. Typed values are kept after an error | Approved (Checkpoint 5) |
| `/provider/services` | A card per service with its length, description and whether clients can book it; Edit, Hide or Offer again | Approved (Checkpoint 5) |
| `/provider/services/new`, `/provider/services/[id]` | Form to add or edit a service. Another provider's service is "not found" | Approved (Checkpoint 5) |

## Admin pages
| Route | Current | Planned |
|---|---|---|
| `/admin` | Overview with All appointments and Run reminders now; clients, providers, appointments today and total appointments; upcoming and waiting-for-an-outcome counts; status chart with a counted legend that opens each list; a bar per provider, split by status; the six newest bookings with Reschedule and View. The sidebar replaces the former Manage links. Empty, loading and error states per section | Approved (Checkpoint 4). Later: clear states for Run reminders now; optional date range for the charts |
| `/admin/users` | User list, add user, activate or deactivate | Add user button that opens the form on its own page or dialog; confirmation before deactivation |
| `/admin/outbox` | Reminder log and stored emails | Clear statement that emails are not delivered |
| `/admin/settings` | Six booking settings | Units, help text and validated ranges |

## Shared signed-in pages
| Route | Current | Planned |
|---|---|---|
| `/appointments` | Upcoming, History and All views; search and status filter; pages of 20 with the total, which keep the search and filter | Date, provider and service filters for admins; cards or scrolling table on mobile |
| `/appointments/[id]` | Details, history and permitted actions; a dialog confirms an outcome before it is recorded | Cancellation dialog; "Confirmed" label |
| `/appointments/[id]/reschedule` | New date and time with the same provider | Same date and slot controls as booking; no preselected time |
| `/notifications` | List and mark all as read | Updated styling and icons |
| Not found | Message and dashboard link | Shared styling |
| Error | Message, Try again, home link and an error reference | Shared styling |

## Assistant — planned
`/assistant`, Clients only. See [AI_INTERFACE_SPECIFICATION.md](AI_INTERFACE_SPECIFICATION.md).

## Optional
Admin user editing. Do not link to it unless it works.

## Profile, every role
`/profile`: initials, name, email address and role; a form to change one's own name; a form to change the password (current, new, confirm), each with a show/hide button. Email address and role are read-only. No picture upload.

## Review order
Each screen is presented at 360px and 1280px as soon as it is complete:
1. Landing page
2. Booking interface
3. Client dashboard
4. Admin dashboard

The patterns are applied to the remaining screens only after these are approved.
