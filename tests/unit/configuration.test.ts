import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { afterEach, test } from "node:test";
import { countAfterToday, countUpcoming } from "../../src/lib/appointments";
import { getCronSecret, isDemoMode, sameSecret } from "../../src/lib/config";
import { one, run } from "../../src/lib/db";
import { verifyPassword } from "../../src/lib/password";
import { SCHEMA_SQL } from "../../src/lib/schema";
import { createInitialAdmin } from "../../src/lib/seed";
import { removeExpiredSessions } from "../../src/lib/sessions";
import { makeProvider, makeService, makeUser, NOW, setNow } from "../helpers/fixtures";

const original = { ...process.env };
afterEach(() => void Object.assign(process.env, original));

test("D7: only a secret of at least 16 characters is accepted", () => {
  for (const s of ["", "change-me", "   ", "x".repeat(15), ` ${"x".repeat(15)} `]) {
    process.env.CRON_SECRET = s;
    assert.equal(getCronSecret(), null, `"${s}"`);
  }
  process.env.CRON_SECRET = "x".repeat(16);
  assert.equal(getCronSecret(), "x".repeat(16));
  delete process.env.CRON_SECRET;
  assert.equal(getCronSecret(), null);
});
test("secret comparison handles any length", () => {
  assert.ok(sameSecret("abc", "abc"));
  for (const other of ["", "ab", "abcd", "ABC"]) assert.ok(!sameSecret("abc", other));
});
test("D11: demo mode is on only for the exact value true", () => {
  for (const v of ["", "false", "1", "TRUE", "yes"]) {
    process.env.DEMO_MODE = v;
    assert.equal(isDemoMode(), false, v);
  }
  process.env.DEMO_MODE = "true";
  assert.equal(isDemoMode(), true);
});

type Row = { email: string; role: string; password_hash: string };
function withDb(fn: (db: DatabaseSync, users: () => Row[]) => void) {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA_SQL);
  fn(db, () => db.prepare("SELECT email, role, password_hash FROM users ORDER BY id").all() as unknown as Row[]);
  db.close();
}
const configure = (email: string, password: string) => Object.assign(process.env, { INITIAL_ADMIN_EMAIL: email, INITIAL_ADMIN_PASSWORD: password });

test("D11: the first admin is created once, with a hashed password", () =>
  withDb((db, users) => {
    configure(" Owner@Example.test ", "long-enough");
    createInitialAdmin(db);
    configure("second@example.test", "long-enough");
    createInitialAdmin(db);
    assert.deepEqual(users().map((u) => [u.email, u.role]), [["owner@example.test", "admin"]]);
    assert.ok(verifyPassword("long-enough", users()[0].password_hash));
  }));
test("D11: nothing is created from missing or weak details", () =>
  withDb((db, users) => {
    for (const [e, p] of [["", ""], ["owner@example.test", ""], ["", "long-enough"], ["owner@example.test", "short"], ["not-an-email", "long-enough"]]) {
      configure(e, p);
      createInitialAdmin(db);
    }
    assert.deepEqual(users(), []);
  }));
test("D11: an existing client is never promoted to admin", () =>
  withDb((db, users) => {
    db.prepare("INSERT INTO users(full_name, email, password_hash, role) VALUES ('C', 'taken@example.test', 'x', 'client')").run();
    configure("taken@example.test", "long-enough");
    createInitialAdmin(db);
    assert.deepEqual(users().map((u) => [u.role, u.password_hash]), [["client", "x"]]);
  }));

test("D13: only sessions that have expired are removed", () => {
  const u = makeUser("client"), now = new Date("2026-03-02T12:00:00.000Z");
  for (const [token, at] of [["past", "2026-03-02T11:59:59.999Z"], ["exact", "2026-03-02T12:00:00.000Z"], ["future", "2026-03-02T12:00:00.001Z"]]) run("INSERT INTO sessions(token, user_id, expires_at) VALUES (?, ?, ?)", token, u.id, at);
  assert.equal(removeExpiredSessions(now), 2);
  assert.ok(one("SELECT 1 FROM sessions WHERE token = 'future'"));
});

test("D10: counts are complete and include only the right appointments", () => {
  setNow(NOW);
  const c = makeUser("client"), p = makeProvider(), s = makeService(p);
  let n = 0;
  const add = (start: string, end: string, status = "booked") => run("INSERT INTO appointments(reference_code, client_id, provider_id, service_id, start_at, end_at, status) VALUES (?, ?, ?, ?, ?, ?, ?)", `CNT-${++n}`, c.id, p.id, s, start, end, status);
  assert.deepEqual([countUpcoming(c.id), countAfterToday(p.id)], [0, 0]);
  for (let d = 10; d < 22; d++) add(`2026-03-${d}T09:00`, `2026-03-${d}T09:30`);
  add("2026-03-02T07:45", "2026-03-02T08:15"); // in progress today
  add("2026-03-02T07:00", "2026-03-02T07:30"); // finished today
  add("2026-03-25T09:00", "2026-03-25T09:30", "cancelled");
  assert.deepEqual([countUpcoming(c.id), countAfterToday(p.id)], [13, 12]);
});
