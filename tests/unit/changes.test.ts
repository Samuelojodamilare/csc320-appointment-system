import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { bookAppointment, cancelAppointment, markAppointment, rescheduleAppointment } from "../../src/lib/appointments";
import { one, run } from "../../src/lib/db";
import { events, makeProvider, makeService, makeUser, MONDAY, NOW, refused, row, setNow, setSetting } from "../helpers/fixtures";

beforeEach(() => {
  setNow(NOW);
  setSetting("cancellation_cutoff_hours", "2");
});
function booking(time = "10:00", minutes = 30) {
  const provider = makeProvider(), client = makeUser("client"), service = makeService(provider, minutes);
  return { provider, client, service, id: bookAppointment(client, service, MONDAY, time, "") };
}

test("cancelling stores the reason and who did it, and tells the other party", () => {
  const { id, client, provider } = booking();
  cancelAppointment(client, id, "  Feeling better  ");
  const a = row(id);
  assert.deepEqual([a.status, a.cancel_reason, a.cancelled_by], ["cancelled", "Feeling better", client.id]);
  assert.deepEqual(events(id), ["created", "cancelled"]);
  assert.equal(one<{ n: number }>("SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND title = 'Appointment cancelled'", provider.id)!.n, 1);
});
test("cancelling needs a reason for every role", () => {
  const { id, client, provider } = booking();
  for (const u of [client, provider, makeUser("admin")]) refused(() => cancelAppointment(u, id, "  "), /reason/);
});
test("a cancelled appointment cannot be changed again, and its time can be rebooked", () => {
  const { id, client, service } = booking();
  cancelAppointment(client, id, "x");
  refused(() => cancelAppointment(client, id, "x"), /Only booked/);
  refused(() => rescheduleAppointment(client, id, MONDAY, "11:00"), /Only booked/);
  assert.ok(bookAppointment(makeUser("client"), service, MONDAY, "10:00", ""));
});
test("client cutoff: exactly 2 hours before is allowed, one minute later is not", () => {
  const a = booking(), b = booking();
  setNow(`${MONDAY}T08:00`);
  cancelAppointment(a.client, a.id, "x");
  assert.equal(row(a.id).status, "cancelled");
  setNow(`${MONDAY}T08:01`);
  refused(() => cancelAppointment(b.client, b.id, "x"), /up to 2 hour/);
  refused(() => rescheduleAppointment(b.client, b.id, MONDAY, "11:30"), /up to 2 hour/);
});
test("the cutoff follows the admin setting", () => {
  const { id, client } = booking();
  setSetting("cancellation_cutoff_hours", "0");
  setNow(`${MONDAY}T09:59`);
  cancelAppointment(client, id, "x");
  assert.equal(row(id).status, "cancelled");
});
test("providers and admins may cancel inside the cutoff, but nobody after the start", () => {
  const a = booking(), b = booking(), c = booking();
  setNow(`${MONDAY}T09:59`);
  cancelAppointment(a.provider, a.id, "x");
  cancelAppointment(makeUser("admin"), b.id, "x");
  setNow(`${MONDAY}T10:00`);
  for (const u of [c.client, c.provider, makeUser("admin")]) refused(() => cancelAppointment(u, c.id, "x"), /already started/);
});
test("rescheduling moves the booking, logs it and clears old reminders", () => {
  const { id, client, service } = booking("10:00", 60);
  run("INSERT INTO reminders(appointment_id, hours_before, status) VALUES (?, 24, 'sent')", id);
  rescheduleAppointment(client, id, MONDAY, "10:30"); // overlaps its own old time, which is fine
  assert.deepEqual([row(id).start_at, row(id).end_at, row(id).status], [`${MONDAY}T10:30`, `${MONDAY}T11:30`, "booked"]);
  assert.deepEqual(events(id), ["created", "rescheduled"]);
  assert.equal(one<{ n: number }>("SELECT COUNT(*) AS n FROM reminders WHERE appointment_id = ?", id)!.n, 0);
  assert.ok(bookAppointment(makeUser("client"), service, MONDAY, "09:30", ""));
});
test("rescheduling to a taken, unchanged or invalid time leaves the original alone", () => {
  const { id, client, service } = booking();
  bookAppointment(makeUser("client"), service, MONDAY, "11:00", "");
  refused(() => rescheduleAppointment(client, id, MONDAY, "11:00"), /no longer free/);
  refused(() => rescheduleAppointment(client, id, MONDAY, "10:00"), /different from the current/);
  refused(() => rescheduleAppointment(client, id, MONDAY, "13:00"), /no longer free/);
  assert.equal(row(id).start_at, `${MONDAY}T10:00`);
});
test("D5: rescheduling to a date that does not exist is refused", () => {
  const { id, client } = booking();
  for (const d of ["2026-04-00", "2026-02-30", "2026-03-32"]) refused(() => rescheduleAppointment(client, id, d, "09:00"), /pick a date and a time/);
});
test("D2: an appointment cannot be moved to a new time with a deactivated provider, but can be cancelled", () => {
  const { id, client, provider } = booking();
  run("UPDATE users SET is_active = 0 WHERE id = ?", provider.id);
  refused(() => rescheduleAppointment(client, id, MONDAY, "11:00"), /provider is not available/);
  cancelAppointment(client, id, "Provider left");
  assert.equal(row(id).status, "cancelled");
});
test("closing is allowed from the start time, once, by provider or admin", () => {
  const a = booking(), b = booking();
  setNow(`${MONDAY}T09:59`);
  refused(() => markAppointment(a.provider, a.id, "completed"), /after its start time/);
  setNow(`${MONDAY}T10:00`);
  markAppointment(a.provider, a.id, "completed");
  markAppointment(makeUser("admin"), b.id, "no_show");
  assert.deepEqual([row(a.id).status, row(b.id).status], ["completed", "no_show"]);
  refused(() => markAppointment(a.provider, a.id, "no_show"), /already closed/);
});
