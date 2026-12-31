# AGENTS.md — AI Coding Agent Instructions

## Project
Temora (academic title: Appointment Scheduling and Management System, ASMS) is an existing general-purpose appointment scheduling web application. It is the CSC 320 Software Laboratory class project of **Group 10**, with a two-week development timeframe. The goal is to improve and complete the existing application, not to build a new one.

## Read before coding
1. `docs/DEVELOPMENT_ROADMAP.md` (current status, approved decisions and daily plan)
2. `docs/PROJECT_OVERVIEW.md` and `docs/PRODUCT_REQUIREMENTS.md`
3. `docs/FUNCTIONAL_REQUIREMENTS.md`
4. `docs/USER_ROLES_AND_PERMISSIONS.md` and `docs/BUSINESS_RULES.md`
5. `docs/SYSTEM_ARCHITECTURE.md`, `docs/DATABASE_SCHEMA.md` and `docs/API_SPECIFICATION.md`
6. `docs/UI_UX_GUIDELINES.md` and `docs/DESIGN_SYSTEM.md`
7. `docs/PAGE_SPECIFICATIONS.md` and `docs/USER_FLOWS.md`
8. `docs/AI_FEATURES.md` and `docs/AI_INTERFACE_SPECIFICATION.md` (planned enhancement)
9. `docs/TESTING_STRATEGY.md`

## Approved stack
- Next.js App Router, React and strict TypeScript.
- SQLite through Node's built-in `node:sqlite`.
- The existing cookie session and scrypt password implementation in `src/lib/auth.ts` and `src/lib/password.ts`.
- Plain CSS with design tokens in `src/app/globals.css`.
- `lucide-react` for icons (approved).
- OpenAI, called only from the server, for the planned AI assistant (subject to API access).

**Do not** introduce PostgreSQL, Prisma, Auth.js or Tailwind CSS, replace authentication, or migrate or reset the database. Any new dependency or schema change needs the owner's explicit approval.

## Non-negotiable engineering rules
- Do not use `any` unless there is a documented, unavoidable reason.
- Keep business logic in `src/lib`, not in page components.
- Validate all untrusted input on the server. Browser attributes such as `required` and `maxLength` are not validation. No validation library is required.
- Enforce authentication, role and ownership checks on the server, not only by hiding controls.
- Every appointment write goes through `src/lib/appointments.ts` and runs inside `transaction()`, which uses `BEGIN IMMEDIATE`. Never bypass the slot recheck.
- Appointment times are stored as wall-clock text (`YYYY-MM-DDTHH:MM`) in the organisation's time zone. Audit timestamps are UTC. Use the helpers in `src/lib/time.ts`.
- Do not invent availability, services, providers, statistics or appointment records.
- Do not claim that an appointment is booked until the transaction commits.
- AI may propose an action, but the client must confirm it with a dedicated control.
- Never expose or log credentials, session tokens or AI keys. Never commit `.env.local`.

## Working with data
- Never delete, reset or overwrite `data/app.db` without permission.
- The test suites use temporary databases automatically. For other experiments, set `DATABASE_PATH` to a temporary file.

## UI implementation rules
- The approved direction is Vibrant Premium Lavender: light, premium and modern, with rich purple, meaningful accents, Inter and Lucide.
- Product names come from `src/lib/brand.ts`. Do not rename the database, cookies, environment variables or repository.
- `docs/DESIGN_SYSTEM.md` is the source of truth for styling. Implement shared tokens and components first.
- Present the landing page, booking interface, Client dashboard and Admin dashboard for review **as each is completed**. Do not apply the patterns to the remaining screens until the owner approves them.
- Show the stored status `booked` as "Confirmed". Do not change the stored value.
- Every visible interactive element must work. Handle loading, empty, error, success and disabled states.
- Check 360, 768 and 1280px layouts, keyboard access and contrast before calling a screen complete.

## Scope control
Fix critical defects, security issues and test coverage before significant UI changes. Do not add payments, multi-tenant billing, video calls, recurring bookings, native apps or WhatsApp integration. Preserve existing diagrams, screenshots and project documentation.

## Development workflow
1. Inspect the existing code and relevant documentation.
2. State a short implementation plan.
3. Implement the smallest complete change.
4. Add or update tests.
5. Run `npm run typecheck`, `npm test` and `npm run test:workflow` (which includes the production build). No lint script is configured.
6. Fix regressions before moving on.
7. Update documentation when behaviour or schema changes.

## Definition of done
- Acceptance criteria pass and existing workflows still work for all three roles.
- Server-side validation and permission checks exist.
- Success and failure states are handled on desktop and mobile.
- Tests cover the important positive and negative paths.
- No secrets or sensitive data are logged.

## Reporting
At the end of each day report the files changed, behaviour implemented, tests run with results, known limitations or blockers, and the proposed next tasks. Mark work accurately as complete, incomplete or blocked. Then wait for approval.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
