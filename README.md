# OASMS - Online Appointment Scheduling and Management System

CSC 320 Software Laboratory group project. A web application for booking,
rescheduling and cancelling appointments, with provider availability,
automatic reminders, appointment history and an admin area.

## Features

- Three roles: **client**, **provider**, **admin** (role-based access on every page)
- Providers set weekly working hours (several windows per day), days off and services
- Clients see only free times and book in three steps
- Clash check inside a database transaction: no double booking for the provider or the client
- Cancel (with a reason) and reschedule, within an admin-set cutoff for clients
- Reminders 24 hours and 1 hour before (in-app notification + email outbox), never sent twice
- Full history: every change to an appointment is logged with who did it and when
- Admin: usage report, all appointments, users, settings, reminder log and email outbox

## Requirements

- Node.js **22.13 or newer** (Node 24 LTS recommended). SQLite is built into Node, so nothing else is needed.

## Run it

```bash
npm install
npm run build
npm start
```

Open http://localhost:3000. For development with live reload: `npm run dev`.

The database file (`data/app.db`) is created and filled with demo data on first start.

### Demo accounts (password `password123`)

| Role | Email |
|------|-------|
| Client | client@demo.test, fatima@demo.test |
| Provider | dr.obi@demo.test, t.bakare@demo.test, h.yusuf@demo.test |
| Admin | admin@demo.test |

## Useful commands

| Command | What it does |
|---------|--------------|
| `npm run reset-db` | Deletes the database so it is recreated with fresh demo data (stop the app first) |
| `npm run reminders` | Calls the reminder job on the running app; schedule it every 15 minutes |
| `npm run typecheck` | Checks the TypeScript code |

## Settings (.env.local)

Copy `.env.example` to `.env.local` to change the database path, time zone
(default Africa/Lagos), the reminder secret (`CRON_SECRET`) or the app URL.

## Project structure

```
src/
  app/                 pages (App Router) and server actions (actions.ts)
    book/              booking flow
    appointments/      lists, details, reschedule
    provider/          availability and services
    admin/             overview, users, settings, reminders & emails
    api/cron/reminders reminder endpoint
  components/          page shell and shared UI
  lib/
    schema.ts          database tables
    seed.ts            demo data
    slots.ts           free-time calculation
    appointments.ts    book / cancel / reschedule / close
    reminders.ts       reminder job
    notify.ts          notifications, email outbox, history events
    auth.ts            sessions and role checks
docs/                  diagrams, screenshots and the documentation page
```

## Notes

- Emails are stored in the outbox (Admin > Reminders & emails). Connect an SMTP
  service in `src/lib/notify.ts` to deliver them.
- Before real use: change all demo passwords, set a strong `CRON_SECRET`, and
  serve over HTTPS with `COOKIE_SECURE=true`.
- Back up by copying `data/app.db` while the app is stopped.
