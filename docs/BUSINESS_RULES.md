# Business Rules

These rules describe the existing implementation unless marked **Planned**.

## Configurable settings

| Setting | Default | Allowed |
|---|---|---|
| Organisation name | Campus Services Centre | 1–80 characters |
| Client cancellation and reschedule cutoff | 2 hours | 0–720 |
| Reminder times | 24 and 1 hours before | 1–168 each |
| Gap between possible start times | 30 minutes | 5–240 |
| Minimum notice for a booking | 60 minutes | 0–10080 |
| Booking horizon | 30 days | 1–365 |

Numbers must be whole. If one value is invalid, none are saved.

## Accounts and login
- People change only their own name and password. Changing the password needs the current one, and logs out every other device. Five wrong current passwords pause password changes for 15 minutes without blocking login.
- New passwords need at least 8 characters. Spaces at the start and end are removed and do not count.
- Five failed logins for one email within 15 minutes pause that email for 15 minutes. Trying again does not extend the pause, and a successful login clears the count.
- Unknown emails are treated the same way, so the message does not reveal which accounts exist.
- Limitations: counts are kept in memory, so they reset when the app restarts and are not shared between copies of the app. Someone could deliberately pause another person's email. There is no limit per device or network address.

## Text limits

| Field | Limit |
|---|---|
| Full name | 3–100 characters |
| Email | 254 |
| Password | 8–200 |
| Specialty | 100 |
| Location | 120 |
| Reason for the visit | 500 |
| Cancellation reason | 500 |

Limits apply to new entries only. Existing records are not changed.

## Demo mode
- Demo accounts and their credentials exist only when `DEMO_MODE` is exactly `true`. The default is off.
- Demo data is added only to an empty database. Turning demo mode off hides the credentials but does **not** delete demo accounts already created, so use a new database for real use.
- Without demo mode, the first administrator comes from `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD`. It is created only while the database has no administrator, and never changes an existing account.

## Time and duration
1. The organisation uses one time zone, `APP_TIMEZONE` (default `Africa/Lagos`).
2. Appointment start and end are stored as local wall-clock text, `YYYY-MM-DDTHH:MM`. This is the approved existing design; do not convert it to UTC.
3. Audit timestamps such as `created_at` are UTC and are converted for display.
4. Service duration is in minutes. There is no buffer between appointments.
5. Do not change `APP_TIMEZONE` once real appointments exist: stored times would keep their digits but mean a different moment.

## Slot generation
1. The whole appointment must fit within one of the provider's working windows for that weekday.
2. Start times begin at the window start and advance by the slot gap.
3. A day marked as time off has no slots.
4. A slot must not overlap a `booked` appointment of the provider **or** the client.
5. A slot must respect minimum notice and the booking horizon.
6. Slots shown in the browser are advisory; the server recalculates them when saving.

## Overlap rule
Two appointments overlap when `a.start < b.end AND b.start < a.end`. Back-to-back appointments are allowed.

The check and the write run in one `BEGIN IMMEDIATE` SQLite transaction. SQLite allows one write transaction at a time, so two simultaneous requests cannot both take a slot. No database constraint enforces this separately, so every appointment write must use `src/lib/appointments.ts`.

## Appointment status

| Stored value | Label | Meaning |
|---|---|---|
| `booked` | Confirmed | Active booking; blocks availability |
| `completed` | Completed | Client attended |
| `cancelled` | Cancelled | Cancelled with a reason; frees the time |
| `no_show` | No-show | Client did not attend |

The interface shows "Confirmed"; the stored value remains `booked`. There is no pending status.

Only `booked` appointments can change, and only to one of the other three. Closed appointments cannot be reopened.

## Booking
- Only signed-in clients book, and only for themselves.
- The service and its provider must both be active.
- The optional note has at most 500 characters.
- The provider is always the service's owner.
- A failed booking leaves no partial record.

## Cancellation
- A reason is required for every role.
- Clients may cancel their own booked appointments up to the cutoff. Providers (own appointments) and admins may cancel until the start time.
- Cancelled records are kept, never deleted.

## Rescheduling
- The same permission and time limits as cancellation apply.
- Provider and service stay the same; the provider must be active, and the new time must differ and be free.
- The change is atomic: if the new time is unavailable, the original booking is unchanged.
- Old reminder records are cleared and the change is added to the history.

## Closing booked time
- A provider may block today or a later day and may remove working hours, even with confirmed appointments in them.
- The server refuses until the provider has been shown every affected appointment (`src/lib/availability.ts`).
- Affected appointments stay confirmed and unchanged until each is rescheduled or cancelled.

## Closing appointments
Only the assigned provider or an admin may mark an appointment completed or no-show, and only after its start time. The outcome is final: it cannot be changed or undone. The interface asks for confirmation first.

## Reminders
- Each appointment gets each reminder at most once.
- If a booking is made too late for a longer reminder, that reminder is recorded as `skipped`.

## AI rules — planned
- AI is not the source of truth and may present only slots returned by the slot engine.
- AI cannot bypass role checks or validation.
- AI must ask for missing details.
- A booking needs a dedicated confirmation control; a chat message is not confirmation.
- The server revalidates everything immediately before booking.
