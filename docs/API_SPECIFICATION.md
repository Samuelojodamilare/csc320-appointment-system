# API Specification

Temora uses server-rendered pages and **server actions**, not a public REST API. This document lists the actions, the one HTTP endpoint and the planned AI interface.

## 1. Server actions (`src/app/actions.ts`)
All fields arrive as form data. Actions redirect with a one-time message: the text is in a 60-second HTTP-only cookie (10 minutes when it also carries typed values), and the address holds only a random `notice` ID that must match it. After a login or registration error, the cookie also carries the typed values, never passwords.

| Action | Role | Fields |
|---|---|---|
| `loginAction` | Public | `email`, `password`, optional `next` (booking pages only) |
| `registerAction` | Public | `full_name`, `email`, `phone`, `password`, `confirm`, optional `next` |
| `logoutAction` | Any session | None |
| `changeNameAction` | Any, own account only | `full_name`; anything else sent is ignored |
| `changePasswordAction` | Any, own account only | `current`, `password`, `confirm`; ends every session of the user, then starts a new one on this device |
| `bookAction` | Client | `service_id`, `date`, `time`, `notes` |
| `reviseBookingAction` | Client | step (`service` or `time`), `service_id`, `date`, `notes`; saves nothing, returns to that step and keeps the note |
| `cancelAction` | Any, with ownership check | `appointment_id`, `reason` |
| `rescheduleAction` | Any, with ownership check | `appointment_id`, `date`, `time` |
| `markAction` | Provider, Admin | `appointment_id`, `outcome`, optional `from` (`dashboard` returns there) |
| `addAvailabilityAction` | Provider | `day_of_week`, `start_time`, `end_time` |
| `deleteAvailabilityAction` | Provider | `id`; `seen` with the ids of affected appointments, sent by the warning |
| `addTimeOffAction` | Provider | `off_date`, `reason`; `seen` as above |
| `deleteTimeOffAction` | Provider | `id` |
| `saveServiceAction` | Provider, own service only | `name`, `duration_minutes`, `description`; `id` to edit an existing one |
| `toggleServiceAction` | Provider | `id` |
| `adminCreateUserAction` | Admin | `full_name`, `email`, `phone`, `role`, `password`, `specialty`, `location` |
| `adminToggleUserAction` | Admin | `id` |
| `saveSettingsAction` | Admin | One field per setting |
| `runRemindersAction` | Admin | None |
| `markAllReadAction` | Any signed-in user | None |

The user's identity and role always come from the session, never from form data.

## 2. HTTP endpoint
### `POST /api/cron/reminders`
- Header: `Authorization: Bearer <CRON_SECRET>`
- Success: `200` with `{ "ok": true, "sent": 1, "ranAt": "<ISO time>" }`
- Wrong or missing secret: `401` with `{ "error": "Unauthorised" }`
- `CRON_SECRET` not configured, or shorter than 16 characters: `503` for every request

## 3. Planned changes
- An action for providers to edit a service.

## 4. AI — planned, not implemented
### `POST /api/ai/chat`
- Signed-in clients only; identity comes from the session.
- Input: a limited list of conversation messages.
- Output: assistant text plus structured services or slots from server tools.
- The endpoint never creates, changes or cancels an appointment. Booking uses `bookAction`.
- Errors: `400` invalid input, `401` signed out, `403` wrong role, `429` limit reached, `503` provider unavailable or not configured.

```json
{
  "error": {
    "code": "AI_UNAVAILABLE",
    "message": "The assistant is unavailable right now. You can still book manually."
  }
}
```
