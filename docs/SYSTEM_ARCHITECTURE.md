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
  |     db, schema, seed   connection, transactions, tables, demo data
  |
  v
SQLite file (data/app.db)

Planned: src/lib/ai (server only) --> OpenAI
           uses the same service and slot functions; never writes
```

## 4. Request pattern
- Pages read data on the server and render HTML. There are currently no client components.
- Forms submit to server actions, which check the role, validate input, call a domain function and redirect with a success or error message.
- Expected failures use `AppError`, whose message is safe to show.
- Use server actions for new form writes. Add a route handler only when a non-form client needs one.

## 5. Data access
- `getDb()` opens one connection per process with WAL mode, foreign keys and a 5-second busy timeout.
- The first database access creates missing tables and, if there are no users, adds demo data.
- Use parameterised queries through `all`, `one` and `run`, and `transaction()` for multi-step writes.
- `DATABASE_PATH` selects the file; tests must use a temporary one.

## 6. Authentication
A random 32-byte token is stored in `sessions` and in the `oasms_session` cookie (HTTP-only, SameSite=Lax, 7 days). Set `COOKIE_SECURE=true` under HTTPS. The role is read from the database on each request and never accepted from the browser.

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
- `npm run reminders` and `npm run reset-db` do not load `.env.local`; they use process variables or the defaults (fix planned for Day 3).
- Emails are recorded, not delivered.
- There is no custom error or loading page yet.
