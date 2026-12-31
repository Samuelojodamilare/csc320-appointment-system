import assert from "node:assert/strict";
import { mock } from "node:test";
import { all, one, run } from "../../src/lib/db";
import { AppError, type AppointmentRow, type User } from "../../src/lib/types";

/** The fixed "current time" used by most tests: a Monday morning in Lagos. */
export const NOW = "2026-03-02T08:00";
export const TODAY = "2026-03-02";
export const MONDAY = "2026-03-09";

let frozen = false;
/** Sets the clock to a Lagos wall-clock time (UTC+1 all year). */
export function setNow(local: string) {
  const now = Date.parse(`${local}:00+01:00`);
  if (frozen) mock.timers.setTime(now);
  else mock.timers.enable({ apis: ["Date"], now });
  frozen = true;
}

let n = 0;
export function makeUser(role: User["role"], name = `${role} ${++n}`): User {
  const email = `${role}.${++n}.${process.pid}@example.test`;
  const id = Number(run("INSERT INTO users(full_name, email, password_hash, role) VALUES (?, ?, 'x', ?)", name, email, role).lastInsertRowid);
  return one<User>("SELECT id, full_name, email, phone, role, is_active, created_at FROM users WHERE id = ?", id)!;
}

type Hours = [day: number, start: string, end: string];
/** Creates a provider who works Mondays 09:00-12:00 unless told otherwise. */
export function makeProvider(hours: Hours[] = [[1, "09:00", "12:00"]]): User {
  const p = makeUser("provider");
  for (const [d, s, e] of hours) run("INSERT INTO availability(provider_id, day_of_week, start_time, end_time) VALUES (?, ?, ?, ?)", p.id, d, s, e);
  return p;
}
export const everyDay = (start: string, end: string): Hours[] => [0, 1, 2, 3, 4, 5, 6].map((d) => [d, start, end]);

export const makeService = (provider: User, minutes = 30) =>
  Number(run("INSERT INTO services(provider_id, name, duration_minutes) VALUES (?, ?, ?)", provider.id, `Service ${++n}`, minutes).lastInsertRowid);

export const setSetting = (key: string, value: string) =>
  run("INSERT INTO settings(key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", key, value);

export const row = (id: number) => one<AppointmentRow>("SELECT * FROM appointments WHERE id = ?", id)!;
export const events = (id: number) => all<{ event_type: string }>("SELECT event_type FROM appointment_events WHERE appointment_id = ? ORDER BY id", id).map((e) => e.event_type);
const count = (table: string) => one<{ n: number }>(`SELECT COUNT(*) AS n FROM ${table}`)!.n;
export const totals = () => ["appointments", "appointment_events", "notifications", "email_outbox", "reminders"].map((t) => [t, count(t)]);

/** Asserts that fn is refused with a friendly message and writes nothing at all. */
export function refused(fn: () => unknown, message: RegExp) {
  const before = totals();
  assert.throws(fn, (e: unknown) => {
    assert.ok(e instanceof AppError, `expected a friendly AppError, got: ${e}`);
    assert.match(e.message, message);
    return true;
  });
  assert.deepEqual(totals(), before, "a refused action must not write anything");
}
