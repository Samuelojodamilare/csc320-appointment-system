# User Roles and Permissions

Roles are stored in `users.role` as `client`, `provider` or `admin`. Each account has one role.

## Client
Can register, browse services, see available slots, book for themselves, view their own appointments and history, cancel or reschedule before the cutoff, and read their own notifications. The planned AI assistant is for clients only.

Cannot see other clients' appointments, manage services or availability, open admin pages or change their role.

## Provider
Can view appointments assigned to them, manage their own weekly hours, days off and services, cancel or reschedule their appointments before the start time, and mark started appointments completed or no-show.

Cannot see other providers' appointments, change other providers' services or hours, book as a client or open admin pages.

## Admin
Can view all appointments, cancel or reschedule them before the start time, close started ones, create users, activate or deactivate accounts, change booking rules, view reports, reminders and the email outbox, and run reminders.

Cannot book as a client or edit providers' services and availability. Providers retain that control by design.

## Permission matrix

| Capability | Client | Provider | Admin |
|---|:---:|:---:|:---:|
| Book an appointment | Yes | No | No |
| View appointments | Own | Assigned | All |
| Cancel or reschedule | Own, before cutoff | Assigned, before start | All, before start |
| Mark completed or no-show | No | Assigned, after start | All, after start |
| Manage services | No | Own | No |
| Manage weekly hours and days off | No | Own | No |
| View own notifications | Yes | Yes | Yes |
| View usage reports | No | No | Yes |
| Create and deactivate users | No | No | Yes |
| Change settings | No | No | Yes |
| View reminders and email outbox | No | No | Yes |
| Use the AI assistant (planned) | Yes | No | No |

## Enforcement
- `requireUser(roles)` in `src/lib/auth.ts` protects pages and server actions. `src/lib/appointments.ts` also checks ownership.
- Signed-out users are redirected to `/login`. Users with the wrong role are redirected to `/dashboard`, and admins continue to `/admin`.
- An appointment the user may not view returns the not-found page (404), so its existence is not revealed.
- The reminder endpoint returns `401` without the correct secret.
- Navigation visibility is never the only protection.
- Public registration always creates a client. Provider and admin accounts are created by an admin or, in demo mode, the demo seed. The first admin can come from `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD`.
- Sessions of deactivated users are deleted and their logins refused.
