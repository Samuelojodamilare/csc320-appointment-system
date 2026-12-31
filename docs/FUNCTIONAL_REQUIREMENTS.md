# Functional Requirements

Each section describes current behaviour. Items marked **Planned** or **Optional** are not implemented.

## 1. Authentication
- Public registration creates a **client** account only: full name (at least 3 characters), email, optional phone (7–15 digits, spaces or `+`), password and confirmation.
- Email must be valid and unique, and is stored in lowercase.
- Passwords are stored as salted scrypt hashes. New passwords need 8–200 characters. Existing accounts with shorter passwords can still log in.
- Login uses one message for an unknown email or wrong password. A deactivated user who enters the correct password is told the account is deactivated.
- Sessions last 7 days, are stored in the database and use an HTTP-only cookie. Sign-out deletes the session.
- Expired sessions are deleted whenever someone logs in.
- After 5 failed logins for one email within 15 minutes, that email is paused for 15 minutes. See the [business rules](BUSINESS_RULES.md#accounts-and-login).
- A visitor who starts booking is asked to log in or register, then returns to the chosen service and day. Only the app's own booking pages are accepted as return addresses.
- After an error, login and registration keep what was typed, except passwords.
- Text fields have [length limits](BUSINESS_RULES.md#text-limits).

## 2. Service management
- A service belongs to one provider: name (3–100 characters), optional description (up to 500), duration (10–240 whole minutes), active flag.
- Providers add and edit their own services and hide or show them. Admins do not manage services.
- Hidden services are not bookable; existing appointments remain.
- A new name or length applies to new bookings only. Every existing appointment, past or coming, keeps the name and length it was booked with, also when it is rescheduled.
- Services are not deleted.
- Not implemented and not planned: price, buffer time and services shared by several providers. "Any available provider" does not apply, because each service has one provider.

## 3. User management
- Admins create client, provider and admin accounts. Providers also get a specialty and optional location.
- Admins activate or deactivate other accounts, not their own. Deactivation ends the user's sessions.
- Services of deactivated providers are not listed, and the server refuses to book or move an appointment to a new time with them. Existing appointments can still be cancelled.
- **Optional:** editing user details and resetting passwords.

## 4. Availability management
- Providers define weekly windows with a weekday, start and end; several windows per day are allowed.
- End must be after start, and windows on the same day must not overlap.
- Providers block or reopen whole days, with an optional reason (up to 200 characters) that clients can see. Past days cannot be blocked.
- Blocking a day, or removing working hours, never cancels or changes an existing booking. If confirmed appointments that have not finished are affected, the provider first sees how many and which, and has to confirm. An appointment booked while the warning is open is shown before anything closes.
- Appointments left on a blocked day are listed under it until they are moved or cancelled.
- Not implemented: partial-day blocks and effective date ranges.

## 5. Appointment booking
Input: service, date, start time and an optional note.

1. Require a signed-in client.
2. Check the note length, and that the service and its provider are active.
3. Recalculate slots inside a write transaction and check that the time is free.
4. Save the appointment, history event, notifications and outbox email together.
5. Report success only after commit.

The note is limited to 500 characters on the server and in the browser. Dates must exist in the calendar. **Planned:** a separate review step.

Statuses are defined in [BUSINESS_RULES.md](BUSINESS_RULES.md#appointment-status).

## 6. Managing appointments
- Lists have Upcoming, History and All views, a status filter, and search by reference, client, provider or service. They are shown in pages of 20 with the total; every record can be reached, and the search and filter are kept between pages.
- Clients see their own appointments, providers see those assigned to them, and admins see all.
- Permitted users cancel (reason required) or reschedule with the same provider and service.
- Clients must act before the cutoff. Providers and admins may act until the start time.
- The provider or an admin marks an appointment completed or no-show after it starts. A dialog names the appointment and says the outcome is final.
- **Planned:** admin filters for date, provider and service.

## 7. Dashboards
- **Client:** next appointment, upcoming list, completed and cancelled counts, latest notifications.
- **Provider:** the figures below, today's schedule, finished appointments to close, the next seven days, and summaries of working hours and services.
- **Admin:** the figures below, the newest bookings and links to the admin pages.

| Admin figure | What it counts |
|---|---|
| Clients, Providers | Accounts with that role, active and deactivated. The card says how many are deactivated |
| Appointments today | Appointments dated today in any status except cancelled |
| Total appointments | Every appointment on record, for all dates and statuses |
| Upcoming | Confirmed appointments that have not ended |
| Waiting for an outcome | Confirmed appointments that have ended but were not marked completed or no-show |
| Appointments by status | Every appointment by its current status. Confirmed equals Upcoming plus Waiting for an outcome |
| By provider | Every appointment assigned to each provider, split by status; bar lengths share one scale |

| Provider figure | What it counts (own appointments only) |
|---|---|
| Today | Appointments dated today in any status except cancelled |
| Upcoming | Confirmed appointments that have not ended |
| Waiting for an outcome | The same definition as for admins |
| Services offered | Services clients can book; hidden ones are mentioned below |

"Waiting for an outcome" starts when the appointment ends. An outcome may already be recorded from its start time.

No trends, percentages or comparisons with earlier periods are shown.

- Counts include every matching appointment, even when the list beside them is shortened.

## 8. Notifications, reminders and email
- In-app notifications cover welcome, booking, rescheduling, cancellation, completion and reminders. The person who cancels or reschedules is not notified in-app of their own action.
- Reminders default to 24 hours and 1 hour before. Each is recorded once; rescheduling clears old records.
- Reminders run when a dashboard, the admin overview or the notifications page opens, when an admin runs them, or through the protected endpoint. Unattended operation needs `npm run reminders` on a schedule.
- Emails are written for the client and stored in the outbox with status `logged`. **They are not delivered.**

## 9. Settings
Admins set the organisation name, cancellation cutoff, reminder hours, slot gap, minimum notice and booking horizon. Values must be whole numbers within the [allowed ranges](BUSINESS_RULES.md#configurable-settings). If one value is invalid, nothing is saved. An unsafe value already in the database is ignored: numeric settings use the default, and invalid reminder hours are skipped.

## 10. AI assistant — planned
See [AI_FEATURES.md](AI_FEATURES.md) and [AI_INTERFACE_SPECIFICATION.md](AI_INTERFACE_SPECIFICATION.md).
