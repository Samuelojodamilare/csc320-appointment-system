# User Flows

These flows match the existing application. Planned changes are marked.

## 1. Client booking
Landing → register or sign in → Dashboard → Book appointment → choose service → choose day and free time → review and add an optional note → Confirm booking → server recheck and save → appointment page with reference.

- **No time is preselected,** and nothing is saved before Confirm booking.
- **Going back** from the review to change the service or time keeps the note.
- **No slots:** the reason is shown and the client chooses another date.
- **Slot taken:** nothing is saved; refreshed times are shown and the note is kept.
- **Changing service or date** loads new times and discards the old selection.
- **Not signed in, or session expired:** opening a booking page asks the client to log in or register, then returns to the chosen service, day and time. If the session expires during confirmation the note is not kept.

## 2. Managing an appointment
My appointments → Upcoming, History or All → View.

- **Cancel:** enter a reason → server checks permission, status and cutoff → status changes and the other party is notified. **Planned:** confirmation dialog.
- **Reschedule:** choose a new date and time → server checks the slot → booking moves atomically. If it fails, the original remains.
- **Inside the cutoff:** clients see why the appointment cannot be changed online and are told to contact the provider.

## 3. Provider setup
Sign in → Services → add services → Availability → add weekly hours → block days off if needed → clients see the resulting slots immediately.

- Overlapping or reversed hours are refused.
- Removing hours or blocking a day does not change existing bookings. The provider is warned about bookings on a blocked day, and they stay listed there.
- Hiding a service stops new bookings and keeps history.
- **Planned:** edit a service.

## 4. Provider daily work
Sign in → Today → open an appointment → before it starts: cancel or reschedule; after it starts: mark completed or no-show and confirm. Finished appointments that still need an outcome can be closed from the dashboard.

## 5. Admin operations
Sign in → Overview → then:
- **Users:** add a user, or activate or deactivate an account.
- **All appointments:** search or filter → view → permitted action.
- **Reminders & emails:** review the log and outbox → run reminders.
- **Settings:** change booking rules → save.

Admins do not edit providers' services or hours.

## 6. AI-assisted booking — planned
Open assistant → describe the need → answer one focused question if details are missing → see real slots → select one → **the same review step as manual booking** → Confirm booking → server recheck and save → appointment page.

- **No match:** offer only alternatives returned by the application.
- **Slot taken:** explain, refresh the options and require a new review.
- **Assistant unavailable:** link to manual booking.
- A chat message is never treated as confirmation.

## 7. Access
Every role can open My profile from the account menu to change their own name or password.

Signed-out users are sent to login. Users who open a page for another role are sent to their own dashboard. Appointments a user may not view show the not-found page.
