import assert from "node:assert/strict";
import { test } from "node:test";
import { all, one } from "../../src/lib/db";
import { runReminders } from "../../src/lib/reminders";
import { addDays, addMinutes, nowLocal, todayLocal } from "../../src/lib/time";
import { run } from "../../src/lib/db";
import { everyDay, makeProvider, makeService, makeUser } from "../helpers/fixtures";
import { race } from "../helpers/race";

// These tests use the real clock, because each racer is a separate process.
const sharedDb = process.env.DATABASE_PATH!;
const date = addDays(todayLocal(), 7);
const booked = (where: string, id: number) => all<{ start_at: string; end_at: string }>(`SELECT start_at, end_at FROM appointments WHERE status = 'booked' AND ${where} = ? ORDER BY start_at`, id);

test("six clients racing for one slot: exactly one wins", async () => {
  const p = makeProvider(everyDay("09:00", "12:00")), serviceId = makeService(p);
  const jobs = Array.from({ length: 6 }, () => ({ action: "book", clientId: makeUser("client").id, serviceId, date, time: "09:00" }));
  const replies = await race(jobs, { sharedDb });
  assert.equal(replies.filter((r) => r.ok).length, 1, JSON.stringify(replies));
  for (const r of replies.filter((x) => !x.ok)) assert.match(String(r.value), /no longer free/);
  assert.equal(booked("provider_id", p.id).length, 1);
});
test("racing for partly overlapping times never leaves an overlap", async () => {
  const p = makeProvider(everyDay("09:00", "11:00")), serviceId = makeService(p, 60);
  const jobs = ["09:00", "09:30", "10:00", "09:30"].map((time) => ({ action: "book", clientId: makeUser("client").id, serviceId, date, time }));
  await race(jobs, { sharedDb });
  const rows = booked("provider_id", p.id);
  assert.ok(rows.length >= 1);
  rows.slice(1).forEach((r, i) => assert.ok(rows[i].end_at <= r.start_at, JSON.stringify(rows)));
});
test("one client racing against themselves with three providers gets one booking", async () => {
  const c = makeUser("client");
  const jobs = [1, 2, 3].map(() => ({ action: "book", clientId: c.id, serviceId: makeService(makeProvider(everyDay("09:00", "12:00"))), date, time: "10:00" }));
  const replies = await race(jobs, { sharedDb });
  assert.equal(replies.filter((r) => r.ok).length, 1, JSON.stringify(replies));
  assert.equal(booked("client_id", c.id).length, 1);
});
test("reminder jobs running at the same time send each reminder once", async () => {
  runReminders(); // clear anything due in the demo data
  const c = makeUser("client"), p = makeProvider(), start = addMinutes(nowLocal(), 300);
  const id = Number(run("INSERT INTO appointments(reference_code, client_id, provider_id, service_id, start_at, end_at) VALUES ('RACE-REM', ?, ?, ?, ?, ?)", c.id, p.id, makeService(p), start, addMinutes(start, 30)).lastInsertRowid);
  const replies = await race([1, 2, 3, 4].map(() => ({ action: "remind" })), { sharedDb });
  assert.ok(replies.every((r) => r.ok), JSON.stringify(replies));
  assert.equal(replies.reduce((sum, r) => sum + Number(r.value), 0), 1);
  assert.equal(one<{ n: number }>("SELECT COUNT(*) AS n FROM notifications WHERE user_id = ?", c.id)!.n, 1);
  assert.equal(one<{ n: number }>("SELECT COUNT(*) AS n FROM reminders WHERE appointment_id = ?", id)!.n, 1);
});
