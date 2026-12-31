import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { bookAppointment, canChange, cancelAppointment, getAppointment, markAppointment } from "../../src/lib/appointments";
import { clientOverview, latestNotes } from "../../src/lib/client-dashboard";
import { hours, howSoon } from "../../src/lib/time";
import { everyDay, makeProvider, makeService, makeUser, NOW, setNow, setSetting } from "../helpers/fixtures";

beforeEach(() => setNow(NOW));

test("the overview counts and orders only the client's own appointments", () => {
  const provider = makeProvider(everyDay("08:00", "18:00"));
  const service = makeService(provider);
  const [client, other] = [makeUser("client"), makeUser("client")];
  assert.deepEqual(clientOverview(client.id), { next: undefined, later: [], upcoming: 0, completed: 0, cancelled: 0 });

  const done = bookAppointment(client, service, "2026-03-02", "12:00", "");
  const dates = ["09", "05", "03", "06", "04", "10", "08"].map((d) => `2026-03-${d}`);
  const ids = Object.fromEntries(dates.map((d) => [d, bookAppointment(client, service, d, "10:00", "")]));
  const dropped = bookAppointment(client, service, "2026-03-11", "10:00", "");
  cancelAppointment(client, dropped, "Busy");
  bookAppointment(other, service, "2026-03-03", "09:00", "");
  setNow("2026-03-02T13:00");
  markAppointment(provider, done, "completed");

  const o = clientOverview(client.id);
  assert.equal(o.next?.id, ids["2026-03-03"]);
  assert.deepEqual(o.later.map((a) => a.start_at.slice(0, 10)), ["2026-03-04", "2026-03-05", "2026-03-06", "2026-03-08"]);
  assert.deepEqual([o.upcoming, o.completed, o.cancelled], [7, 1, 1]);
  assert.ok(latestNotes(client.id).length === 6 && latestNotes(client.id)[0].title === "Appointment completed");
});

test("an appointment stays next while it is happening and is then dropped", () => {
  const provider = makeProvider(everyDay("08:00", "18:00"));
  const client = makeUser("client");
  const id = bookAppointment(client, makeService(provider), "2026-03-02", "12:00", "");
  setNow("2026-03-02T12:10");
  assert.equal(clientOverview(client.id).next?.id, id);
  setNow("2026-03-02T12:31");
  assert.equal(clientOverview(client.id).next, undefined);
});

test("rescheduling is offered only while the action would accept it", () => {
  setSetting("cancellation_cutoff_hours", "2");
  const provider = makeProvider(everyDay("08:00", "18:00"));
  const [client, stranger] = [makeUser("client"), makeUser("client")];
  const a = getAppointment(bookAppointment(client, makeService(provider), "2026-03-02", "12:00", ""))!;
  assert.ok(canChange(client, a, "2026-03-02T10:00"));
  assert.ok(!canChange(client, a, "2026-03-02T10:01"));
  assert.ok(canChange(provider, a, "2026-03-02T11:59"));
  assert.ok(!canChange(provider, a, "2026-03-02T12:00"));
  assert.ok(!canChange(stranger, a, "2026-03-02T08:00"));
  assert.ok(!canChange(client, { ...a, status: "cancelled" }, "2026-03-02T08:00"));
});

test("howSoon counts calendar days, not hours", () => {
  assert.equal(howSoon("2026-03-02T23:00", "2026-03-02T08:00"), "Today");
  assert.equal(howSoon("2026-03-03T00:10", "2026-03-02T23:50"), "Tomorrow");
  assert.equal(howSoon("2026-04-01T09:00", "2026-03-30T10:00"), "In 2 days");
  assert.equal(howSoon("2026-03-02T08:00", "2026-03-02T08:00"), "Happening now");
  assert.deepEqual([0, 1, 2].map(hours), ["0 hours", "1 hour", "2 hours"]);
});
