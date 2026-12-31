# System Architecture

## 1. Style
A modular monolith: one Next.js application containing the pages, server actions, scheduling logic and database access. The existing diagrams are in [diagrams/](diagrams/) ([architecture](diagrams/architecture.png), [entity relationships](diagrams/er-diagram.png), [flowchart](diagrams/system-flowchart.png)).

## 2. Technology

| Layer | Technology |
|---|---|
| Framework | Next.js 16 App Router, React 19 |
| Language | TypeScript (strict) |
| Database | SQLite through Node's built-in `node:sqlite` |
| Authentication | Existing database sessions, HTTP-only cookie, scrypt hashes |
| Styling | Plain CSS in `src/app/globals.css` |
| Icons | `lucide-react` (approved, not yet installed) |
| AI | OpenAI from a server-only module (planned) |

PostgreSQL, Prisma, Auth.js and Tailwind CSS are **not** used and must not be introduced without approval.

## 3. Structure
```text
Browser (HTML pages and forms)
  |
  v
Next.js server
  +-- Pages (server components)          src/app/**/page.tsx
  +-- Server actions (all form writes)   src/app/actions.ts
  +-- Reminder endpoint                  src/app/api/cron/reminders
  |
  +-- Domain modules                     src/lib
  |     auth, password     sessions, role checks, hashing
  |     slots              available-time calculation
  |     appointments       book, cancel, reschedule, close
  |     reminders, notify  reminders, notifications, outbox, history
  |     settings, time     booking rules, time zone helpers
  |     db, schema, seed   connection, transactions, tables, demo data, first admin
  |     validation         text limits and account checks
  |     openings           next free times for the public page
  |     return-path        safe return to booking after login
  |     login-limit        failed-login counts, in memory
  |     sessions, notice   expired-session clean-up, one-time messages
  |     config             demo mode and reminder secret
  |
  v
SQLite file (data/app.db)

Planned: src/lib/ai (server only) --> OpenAI
           uses the same service and slot functions; never writes
```

## 4. Request pattern
- Pages read data on the server and render HTML. Client components are limited to the error page, the navigation menu (`SiteMenu.tsx`), the desktop account menu (`AccountMenu.tsx`), section loading and errors (`SectionBoundary.tsx`), loading labels (`SubmitButton.tsx`, `LinkLabel.tsx`), the landing page's schedule preview (`SchedulePreview.tsx`) scroll reveal (`Reveal.tsx`) and the booking steps (`BookingSteps.tsx`, `TimePicker.tsx`, `LinkPending.tsx`). Booking also works without JavaScript. The preview receives availability from the server; booking still rechecks it.
- Forms submit to server actions, which check the role, validate input, call a domain function and redirect with a one-time message (`src/lib/notice.ts`).
- Expected failures use `AppError`, whose message is safe to show.
- Use server actions for new form writes. Add a route handler only when a non-form client needs one.

## 5. Data access
- `getDb()` opens one connection per process with WAL mode, foreign keys and a 5-second busy timeout.
- The first database access creates missing tables and, if there are no users and `DEMO_MODE=true`, adds demo data. It also creates the configured first administrator when there is none.
- Use parameterised queries through `all`, `one` and `run`, and `transaction()` for multi-step writes.
- `DATABASE_PATH` selects the file; tests must use a temporary one.

## 6. Authentication
A random 32-byte token is stored in `sessions` and in the `oasms_session` cookie (HTTP-only, SameSite=Lax, 7 days). Set `COOKIE_SECURE=true` under HTTPS. The role is read from the database on each request and never accepted from the browser. Expired sessions are deleted at each login. Failed logins are limited in memory, which suits the single-instance design; see the [limitations](BUSINESS_RULES.md#accounts-and-login).

## 7. AI integration — planned
- One server-only module calls OpenAI, with the key and model in server environment variables.
- The model gets two read-only tools, `searchServices` and `findAvailableSlots`, backed by existing code. It has no database access or write tool.
- Selecting a slot opens the normal booking review step; confirmation uses the existing booking action and transaction.
- Failure or missing configuration must not affect manual booking.

## 8. Running and hosting
- Requires Node.js 22.13 or newer. Run `npm run build`, then `npm start`.
- SQLite needs a persistent, writable disk and one application instance. Platforms with temporary file systems, such as Vercel functions, are unsuitable for this design.
- A local production build is the primary demonstration environment.
- Schedule `npm run reminders` every 15 minutes for unattended reminders.

## 9. Known technical limitations
- Failed-login counts reset when the app restarts.
- Emails are recorded, not delivered.
- There is no loading page yet.
