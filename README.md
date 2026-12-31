# Temora — Appointment Scheduling and Management System (ASMS)

*Make time for what matters.*

Temora is a general-purpose web application for booking, rescheduling and cancelling appointments, managing provider availability, sending appointment reminders, reviewing appointment history and administering scheduling operations.

This is a group project: **CSC 320 Software Laboratory — Group 10**, with a two-week development timeframe. The planned next improvements are the approved Vibrant Premium Lavender user interface and an integrated AI-assisted booking experience.

## Current features

The application currently provides:

- Three roles: **Client**, **Provider** and **Admin**, with role-based access checks.
- Providers configure weekly working hours (including multiple windows per day), days off and services.
- Clients see available times and book appointments in three steps.
- Appointment clash checks run inside a database transaction to prevent double bookings for both providers and clients.
- Clients can cancel (with a reason) and reschedule within the administrator-configured cutoff.
- Reminders are generated 24 hours and 1 hour before appointments through in-app notifications and an email outbox, with duplicate prevention. They run when a dashboard opens or through a scheduled command.
- Appointment history records changes, the person responsible and the time of the change.
- Administrators manage users, appointments, settings, usage reports, reminder logs and the email outbox.

Known defects, missing features and the current plan are listed in the [development roadmap](docs/DEVELOPMENT_ROADMAP.md).

## User roles

| Role | Responsibilities |
|---|---|
| Client | Browse services, check availability, book, view, reschedule and cancel eligible appointments. |
| Provider | Manage assigned services, working hours, days off and appointment schedule. |
| Admin | Manage users, appointments, settings, reporting, reminders and email outbox. |

Preserve all three roles. Providers control their own services and availability; admins do not edit them. Do not remove provider accounts or change access permissions without approval.

## Technology stack

| Layer | Current implementation / direction |
|---|---|
| Frontend and backend | Next.js App Router, TypeScript and server actions |
| Database | SQLite using Node.js built-in support |
| Authentication | Existing session and role checks in src/lib/auth.ts |
| UI styling | Plain CSS in src/app/globals.css; Vibrant Premium Lavender design tokens. Tailwind CSS is not used |
| Typography and icons | Inter and Lucide (`lucide-react`) |
| AI integration (planned) | OpenAI from the server, subject to API access and configuration |

Retain the current SQLite database, existing application structure and working authentication. Do not initialise a new Next.js project or introduce PostgreSQL, Prisma, Auth.js or Tailwind CSS. Any migration requires explicit approval.

## Requirements

- Node.js **22.13 or newer** (Node 24 LTS recommended, as documented by the existing project).
- npm, included with Node.js.
- No separate database server is required for the existing SQLite implementation.

## Run the application

First copy `.env.example` to `.env.local`. For a local demonstration, set `DEMO_MODE=true` in it; otherwise set the first administrator (see [Environment configuration](#environment-configuration)).

From the project root (the folder containing package.json):

```bash
npm ci
npm run build
npm start
```

Open http://localhost:3000.

For development with live reload:

```bash
npm run dev
```

The application creates `data/app.db` on first start. Demo data is added only when `DEMO_MODE=true`.

### Demo accounts

To use them, set `DEMO_MODE=true` in `.env.local` **before the first start** (see [Environment configuration](#environment-configuration)). If the database already exists without demo data, stop the app and run `npm run reset-db`, which deletes everything in it.

All demo accounts use the password `password123`. These are for local demonstration only.

| Role | Email |
|---|---|
| Client | client@demo.test, fatima@demo.test |
| Provider | dr.obi@demo.test, t.bakare@demo.test, h.yusuf@demo.test |
| Admin | admin@demo.test |

### Useful commands

| Command | Purpose |
|---|---|
| `npm run dev` | Start the development server with live reload |
| `npm run build` | Build the application for production |
| `npm start` | Run the production build |
| `npm run typecheck` | Check TypeScript code |
| `npm test` | Run unit and database tests on temporary databases (Node.js 22.15 or newer) |
| `npm run test:workflow` | Build the app and run the workflow tests for all three roles; stop any running `npm start` first |
| `npm run reminders` | Call the reminder job on the running application; schedule every 15 minutes when required |
| `npm run reset-db` | **Destructive:** deletes the database named in your settings; the next start recreates it, with demo data only in demo mode. Stop the app and back up important data first. |

## Environment configuration

Copy `.env.example` to `.env.local` and change what you need:

| Variable | Purpose |
|---|---|
| `DATABASE_PATH` | SQLite file; default `./data/app.db` |
| `APP_TIMEZONE` | Default `Africa/Lagos` |
| `DEMO_MODE` | `true` for local demonstrations only; default off |
| `INITIAL_ADMIN_EMAIL`, `INITIAL_ADMIN_PASSWORD` | First administrator when demo mode is off |
| `CRON_SECRET` | At least 16 characters; the reminder endpoint is closed without it |
| `APP_URL` | Address used by `npm run reminders` |
| `COOKIE_SECURE` | `true` only under HTTPS |

Git ignores every `.env` file except `.env.example`.

`npm run reminders` and `npm run reset-db` read the same files. Values set in the terminal win over `.env.local`, which wins over `.env`.

Never commit real secrets or `.env.local`. When the AI assistant is implemented, its OpenAI key and model will use the server-only variables described in [AI features](docs/AI_FEATURES.md). Do not expose AI secrets in client code or `NEXT_PUBLIC_*` variables.

## Main workflows

### Client
Browse services → select a service, date and time → confirm (a separate review step is planned) → view appointment or manage it within permitted rules.

### Provider
Sign in → configure services and availability → review assigned appointments and schedule.

### Administrator
Sign in → manage users and settings → review appointments and usage reports → monitor reminders and email outbox.

## Approved UI/UX direction — Vibrant Premium Lavender

The application should feel like a premium, light, modern scheduling product. Client, Provider and Admin screens must use consistent design tokens while retaining distinct role-specific navigation and actions.

| Token | Colour | Usage |
|---|---|---|
| Primary Purple | `#7546C9` | Primary buttons, links and active controls |
| Deep Plum | `#36204F` | Headings and emphasis |
| Rich Lavender | `#A278E8` | Decoration and outlines, not text |
| Soft Lavender | `#E7DAFC` | Selected states and highlights |
| Page Background | `#F8F5FF` | Page backgrounds |
| Surface | `#FFFFFF` | Cards and form surfaces |
| Peach, mint, periwinkle | See the design system | Service icons, dashboard counts and highlights |

- Inter typography, Lucide icons, subtle borders and restrained shadows.
- Consistent reusable forms, buttons, cards, status badges and navigation.
- Mobile-first responsive layouts and keyboard-accessible interactions.
- Clear loading, empty, error, success and disabled states.
- Avoid excessive gradients, generic blue-and-white styling, fake data, dead controls and unnecessary decoration.
- The landing, booking, Client dashboard and Admin dashboard screens are reviewed as each is completed, before the system is applied throughout. Include Provider availability and schedule screens in the UI regression review.

See [Design System](docs/DESIGN_SYSTEM.md) for full tokens and component specifications.

## Planned enhancement — AI booking assistant

The AI assistant is a proposed enhancement, not an existing or verified feature. It should:

1. Accept a natural-language appointment request.
2. Ask for missing service or date preferences.
3. Retrieve actual bookable services and times from the existing application.
4. Present real available slots with provider, date, time and duration.
5. Display a booking review and require explicit client confirmation.
6. Use the existing authorised booking transaction to validate and create the appointment.
7. Report confirmation only after a successful commit.

The assistant must never invent availability, bypass role checks or independently create, cancel or reschedule appointments. Manual booking must remain functional when the AI provider is unavailable. Keep API keys server-side. See [AI interface specification](docs/AI_INTERFACE_SPECIFICATION.md).

## Project structure

```text
project-root/
  CLAUDE.md             AI coding instructions
  AGENTS.md             Development rules
  README.md             This project guide
  .env.example          Existing environment template
  data/                 Local SQLite database
  scripts/              Project utility scripts
  docs/                 Existing diagrams, screenshots, and project specifications
  tests/                Automated tests (unit, workflow and helpers)
  src/
    app/                App Router pages and server actions (actions.ts)
      book/             Booking flow
      appointments/     Lists, details, rescheduling
      provider/         Provider availability and services
      admin/            Overview, users, settings, reminders and emails
      api/cron/reminders Reminder endpoint
    components/         Page shell and shared UI
    lib/                Domain logic
      schema.ts         Database tables
      upgrade.ts        Upgrades of an existing database
      seed.ts           Demo data
      slots.ts          Available-time calculation
      appointments.ts   Book, cancel, reschedule, close
      reminders.ts      Reminder job
      notify.ts         Notifications, email outbox and history events
      auth.ts           Sessions and role checks
```

## Project documentation and Claude Code

| Document | Purpose |
|---|---|
| CLAUDE.md / AGENTS.md | Coding-agent guidance and implementation rules |
| docs/PROJECT_OVERVIEW.md | Project vision and scope |
| docs/PRODUCT_REQUIREMENTS.md / FUNCTIONAL_REQUIREMENTS.md | Product and feature requirements |
| docs/USER_ROLES_AND_PERMISSIONS.md / BUSINESS_RULES.md | Access and scheduling rules |
| docs/UI_UX_GUIDELINES.md / DESIGN_SYSTEM.md | Approved experience and visual standards |
| docs/PAGE_SPECIFICATIONS.md / USER_FLOWS.md | Screen requirements and user journeys |
| docs/AI_FEATURES.md / AI_INTERFACE_SPECIFICATION.md | Planned AI assistant capabilities and interactions |
| docs/SYSTEM_ARCHITECTURE.md / DATABASE_SCHEMA.md / API_SPECIFICATION.md | Technical reference |
| docs/TESTING_STRATEGY.md / DEVELOPMENT_ROADMAP.md | Testing and two-week delivery plan |
| docs/documentation-page/ | Original project write-up with screenshots (update planned) |
| docs/diagrams/, docs/screenshots/, docs/schema.sql | Diagrams, original screenshots and readable schema |

### Documentation status

The specifications were reconciled with the existing application on Day 1. They separate current behaviour from planned work. If a document and the code disagree, the code describes current behaviour; report and correct the difference.

### Implementation priorities

1. Keep the automated tests passing and extend them with each change.
2. Complete security and reliability improvements.
3. Apply Vibrant Premium Lavender screen by screen, with review checkpoints.
4. Integrate AI-assisted booking after manual booking is reliable.
5. Complete regression testing, documentation and demonstration preparation.

See the [development roadmap](docs/DEVELOPMENT_ROADMAP.md) for the daily plan.

Do not introduce payment integration or other enterprise features during the class-project timebox.

## Testing and release

Run `npm run typecheck`, `npm test` and `npm run test:workflow`. See the [testing strategy](docs/TESTING_STRATEGY.md). Verify the following before submission:

- Authentication and role restrictions for all three user roles.
- Provider service and availability management, including multiple daily intervals and days off.
- Booking and simultaneous clash protection for client and provider.
- Cancellation and rescheduling, including cutoff and reason rules.
- Reminder generation, duplicate prevention, notification/outbox behaviour and appointment history.
- Admin reports, settings and reminder log.
- Responsive layouts, accessible controls and real success/error states.
- AI proposal and explicit confirmation, slot conflict and fallback (if the enhancement is implemented).

## Operational notes

- Email messages are stored in the outbox (Admin > Reminders & emails). Connect an SMTP service in `src/lib/notify.ts` to deliver them; do not claim external email delivery until configured and tested.
- Before real use, start with a new database and `DEMO_MODE` off, set a strong `CRON_SECRET`, use HTTPS and set `COOKIE_SECURE=true`.
- Back up by copying `data/app.db` while the app is stopped. Do not reset the database without authorisation and a backup.
- This is a class-project MVP, not a production security or deployment certification.
