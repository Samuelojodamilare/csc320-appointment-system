import assert from "node:assert/strict";
import { test } from "node:test";
import { adminFigures, providerLoads, recentBookings, statusCounts, STATUSES } from "../../src/lib/admin-dashboard";
import { bookAppointment, cancelAppointment, markAppointment } from "../../src/lib/appointments";
import { run } from "../../src/lib/db";
import { everyDay, makeProvider, makeService, makeUser, NOW, setNow } from "../helpers/fixtures";

const load = (id: number) => providerLoads().find((p) => p.id === id)!;

test("with no records every figure is zero, not empty", () => {
  setNow(NOW);
  run("DELETE FROM appointments"); // the demo appointments in this temporary test database
  assert.deepEqual({ ...statusCounts() }, { booked: 0, completed: 0, cancelled: 0, no_show: 0 });
  const f = adminFigures();
  assert.deepEqual([f.total, f.today, f.upcoming, f.unclosed], [0, 0, 0, 0]);
  assert.deepEqual(recentBookings(), []);
});

test("figures and charts count what their labels say, and agree with each other", () => {
  setNow(NOW);
  const before = adminFigures();
  const [busy, quiet, idle] = [makeProvider(everyDay("08:00", "18:00")), makeProvider(everyDay("08:00", "18:00")), makeProvider()];
  const [client, left] = [makeUser("client"), makeUser("client")];
  run("UPDATE users SET is_active = 0 WHERE id IN (?, ?)", left.id, idle.id);
  const [a, b] = [makeService(busy), makeService(quiet)];
  const done = bookAppointment(client, a, "2026-03-02", "10:00", "");
  const missed = bookAppointment(client, a, "2026-03-02", "10:30", "");
  bookAppointment(client, a, "2026-03-02", "11:00", ""); // finished, never closed
  bookAppointment(client, a, "2026-03-02", "15:00", ""); // still to come today
  cancelAppointment(client, bookAppointment(client, b, "2026-03-02", "16:00", ""), "Busy"); // cancelled, today
  const last = bookAppointment(client, b, "2026-03-09", "09:00", ""); // another day
  setNow("2026-03-02T12:00");
  markAppointment(busy, done, "completed");
  markAppointment(busy, missed, "no_show");

  const f = adminFigures();
  assert.equal(f.clients - before.clients, 2);
  assert.equal(f.clientsOff - before.clientsOff, 1);
  assert.equal(f.providers - before.providers, 3);
  assert.equal(f.providersOff - before.providersOff, 1);
  assert.deepEqual([f.total, f.today, f.upcoming, f.unclosed], [6, 4, 2, 1]);

  const counts = { ...statusCounts() };
  assert.deepEqual(counts, { booked: 3, completed: 1, cancelled: 1, no_show: 1 });
  assert.equal(counts.booked, f.upcoming + f.unclosed, "confirmed is upcoming plus waiting for an outcome");
  assert.equal(STATUSES.reduce((n, s) => n + counts[s], 0), f.total);

  assert.deepEqual([load(busy.id).total, load(quiet.id).total, load(idle.id).total], [4, 2, 0]);
  assert.deepEqual([load(busy.id).booked, load(busy.id).completed, load(busy.id).no_show, load(quiet.id).cancelled], [2, 1, 1, 1]);
  assert.equal(load(idle.id).is_active, 0);
  assert.equal(providerLoads().reduce((n, p) => n + p.total, 0), f.total);
  assert.equal(providerLoads()[0].id, busy.id, "busiest first");
  assert.equal(recentBookings()[0].id, last, "newest booking first, whatever its date");
});
