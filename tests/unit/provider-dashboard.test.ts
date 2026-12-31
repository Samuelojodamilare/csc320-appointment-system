import assert from "node:assert/strict";
import { test } from "node:test";
import { adminFigures } from "../../src/lib/admin-dashboard";
import { bookAppointment, cancelAppointment, countAppointments, getAppointment, listAppointments, markAppointment, PAGE_SIZE, rescheduleAppointment } from "../../src/lib/appointments";
import { run } from "../../src/lib/db";
import { dayPlans, daySchedule, daysOff, hoursSummary, nextAppointments, outcomeQueue, phases, providerFigures, weeklyHours } from "../../src/lib/provider-dashboard";
import { duration } from "../../src/lib/time";
import type { AppointmentRow } from "../../src/lib/types";
import { everyDay, makeProvider, makeService, makeUser, NOW, refused, setNow, TODAY } from "../helpers/fixtures";

/** A provider's Monday: completed, cancelled, unmarked, in progress, next and later appointments. */
function busyDay() {
  setNow(NOW);
  const provider = makeProvider(everyDay("08:00", "18:00"));
  const client = makeUser("client");
  const service = makeService(provider, 60);
  const at = (time: string, date = TODAY) => bookAppointment(client, service, date, time, "");
  const ids = { done: at("09:00"), cancelled: at("10:00"), unmarked: at("11:00"), current: at("12:00"), next: at("14:00"), later: at("16:00") };
  cancelAppointment(client, ids.cancelled, "Busy");
  setNow("2026-03-02T12:30");
  markAppointment(provider, ids.done, "completed");
  return { provider, client, service, at, ids };
}

test("a new provider has zero figures and empty lists", () => {
  setNow(NOW);
  const p = makeProvider([]);
  assert.deepEqual({ ...providerFigures(p.id) }, { today: 0, left: 0, upcoming: 0, unclosed: 0, offered: 0, hidden: 0 });
  assert.deepEqual([daySchedule(p.id, TODAY), nextAppointments(p.id), outcomeQueue(p.id), daysOff(p.id), hoursSummary(weeklyHours(p.id))], [[], [], [], [], []]);
});

test("figures count what their labels say", () => {
  const { provider, at } = busyDay();
  at("09:00", "2026-03-03");
  const f = providerFigures(provider.id);
  assert.equal(f.today, 5, "every appointment today except the cancelled one");
  assert.equal(f.left, 2);
  assert.equal(f.upcoming, 4, "in progress, two later today and one tomorrow");
  assert.equal(f.unclosed, 1);
  assert.equal(f.offered, 1);
});

test("the day's schedule keeps every status, in time order, and says where each one stands", () => {
  const { provider } = busyDay();
  const rows = daySchedule(provider.id, TODAY);
  assert.deepEqual(rows.map((a) => a.start_at.slice(11)), ["09:00", "10:00", "11:00", "12:00", "14:00", "16:00"]);
  assert.deepEqual(phases(rows), ["closed", "closed", "waiting", "now", "next", "later"]);
});

test("the present moment moves appointments on at the right minute", () => {
  const { provider } = busyDay();
  const rows = daySchedule(provider.id, TODAY);
  const current = (now: string) => phases(rows, `${TODAY}T${now}`)[3];
  assert.equal(current("11:59"), "next");
  assert.equal(current("12:00"), "now");
  assert.equal(current("13:00"), "now");
  assert.equal(current("13:01"), "waiting");
});

test("a cancelled appointment is never the next one", () => {
  const { ids, provider } = busyDay();
  cancelAppointment(provider, ids.next, "Busy");
  assert.deepEqual(phases(daySchedule(provider.id, TODAY)).slice(4), ["closed", "next"]);
});

test("waiting for an outcome means finished and unmarked, for providers and admins alike", () => {
  setNow("2026-03-02T12:30");
  const before = adminFigures().unclosed;
  const { provider, ids } = busyDay();
  const waiting = () => outcomeQueue(provider.id).map((a) => a.id);
  assert.deepEqual(waiting(), [ids.unmarked], "an appointment in progress is not waiting");
  assert.equal(adminFigures().unclosed - before, providerFigures(provider.id).unclosed);
  setNow("2026-03-02T13:01");
  assert.deepEqual(waiting(), [ids.unmarked, ids.current]);
  markAppointment(provider, ids.unmarked, "no_show");
  assert.deepEqual(waiting(), [ids.current]);
  assert.equal(providerFigures(provider.id).unclosed, 1);
});

test("the rule for recording an outcome is unchanged: after the start, once, by the right people", () => {
  const { provider, ids } = busyDay();
  refused(() => markAppointment(provider, ids.next, "completed"), /after its start time/);
  refused(() => markAppointment(makeProvider(), ids.unmarked, "completed"), /Only the provider/);
  markAppointment(provider, ids.current, "completed"); // started, not finished: still allowed
  refused(() => markAppointment(provider, ids.current, "no_show"), /already closed/);
});

test("the seven-day view shows hours, blocked days and confirmed bookings only", () => {
  setNow(NOW);
  const p = makeProvider([[2, "09:00", "12:00"], [2, "13:00", "17:00"], [3, "09:00", "12:00"]]);
  const client = makeUser("client");
  const service = makeService(p);
  bookAppointment(client, service, "2026-03-03", "09:00", "");
  cancelAppointment(client, bookAppointment(client, service, "2026-03-03", "10:00", ""), "Busy");
  bookAppointment(client, service, "2026-03-04", "09:00", "");
  run("INSERT INTO time_off(provider_id, off_date, reason) VALUES (?, '2026-03-04', 'Training')", p.id);
  const days = dayPlans(p.id, "2026-03-03");
  assert.deepEqual(days.map((d) => d.date.slice(8)), ["03", "04", "05", "06", "07", "08", "09"]);
  assert.deepEqual([days[0].booked, days[0].hours.length, days[0].off], [1, 2, null]);
  assert.deepEqual([days[1].booked, days[1].off], [1, { reason: "Training" }], "a blocked day keeps its bookings");
  assert.equal(days[2].hours.length, 0);
});

test("a blocked day lists the confirmed appointments still on it, and cancels none", () => {
  setNow(NOW);
  const p = makeProvider(everyDay("08:00", "18:00"));
  const client = makeUser("client");
  const service = makeService(p);
  const kept = bookAppointment(client, service, "2026-03-05", "09:00", "");
  cancelAppointment(client, bookAppointment(client, service, "2026-03-05", "11:00", ""), "Busy");
  run("INSERT INTO time_off(provider_id, off_date) VALUES (?, '2026-03-05')", p.id);
  assert.deepEqual(daysOff(p.id).map((d) => d.booked.map((a) => a.id)), [[kept]]);
  assert.equal(getAppointment(kept)!.status, "booked");
  refused(() => bookAppointment(client, service, "2026-03-05", "13:00", ""), /./);
});

test("one provider never sees another's appointments", () => {
  const { provider } = busyDay();
  const other = makeProvider();
  assert.ok(daySchedule(provider.id, TODAY).length > 0);
  assert.equal(daySchedule(other.id, TODAY).length + outcomeQueue(other.id).length + countAppointments(other, "all", "", ""), 0);
});

test("the hours summary joins neighbouring days that are the same", () => {
  setNow(NOW);
  const summary = (hours: [number, string, string][]) => hoursSummary(weeklyHours(makeProvider(hours).id)).map((l) => `${l.days}: ${l.hours}`);
  assert.deepEqual(summary([1, 2, 3].map((d) => [d, "09:00", "12:00"] as [number, string, string]).concat([[6, "10:00", "14:00"], [0, "10:00", "14:00"]])), [
    "Monday to Wednesday: 9:00 am to 12:00 pm",
    "Saturday and Sunday: 10:00 am to 2:00 pm",
  ]);
  assert.deepEqual([duration(5), duration(60), duration(125), duration(1)], ["5 minutes", "1 hour", "2 hours 5 minutes", "1 minute"]);
});

test("changing a service's length leaves booked appointments as they were, also when they move", () => {
  const { provider, client, service, ids } = busyDay();
  run("UPDATE services SET duration_minutes = 15 WHERE id = ?", service);
  assert.equal(getAppointment(ids.later)!.duration_minutes, 60);
  rescheduleAppointment(client, ids.later, "2026-03-04", "09:00");
  assert.equal(getAppointment(ids.later)!.end_at, "2026-03-04T10:00");
  const fresh = bookAppointment(client, service, "2026-03-05", "09:00", "");
  assert.equal(getAppointment(fresh)!.end_at, "2026-03-05T09:15");
  assert.ok(provider);
});

test("D18: every record can be reached, once, however long the list", () => {
  setNow(NOW);
  const provider = makeProvider();
  const client = makeUser("client");
  const service = makeService(provider);
  const total = 245; // more than the 200 the list used to stop at
  for (let i = 0; i < total; i++) {
    const start = `2025-0${1 + (i % 9)}-10T09:00`; // many share a start time, which must not repeat or lose any
    run("INSERT INTO appointments(reference_code, client_id, provider_id, service_id, start_at, end_at, status) VALUES (?, ?, ?, ?, ?, ?, ?)", `D18-${i}`, client.id, provider.id, service, start, start.replace("09:00", "09:30"), i % 5 ? "completed" : "cancelled");
  }
  const read = (status: string, q: string) => {
    const rows: AppointmentRow[] = [];
    for (let page = 1; ; page++) {
      const next = listAppointments(provider, "history", status, q, page);
      assert.ok(next.length <= PAGE_SIZE);
      if (next.length === 0) return rows;
      rows.push(...next);
    }
  };
  const all = read("", "");
  assert.equal(new Set(all.map((a) => a.id)).size, total);
  assert.equal(all.length, countAppointments(provider, "history", "", ""));
  assert.deepEqual(all.map((a) => a.start_at), all.map((a) => a.start_at).sort().reverse());
  assert.equal(read("cancelled", "").length, 49);
  assert.equal(read("cancelled", "D18-1").length, countAppointments(provider, "history", "cancelled", "D18-1"));
});
