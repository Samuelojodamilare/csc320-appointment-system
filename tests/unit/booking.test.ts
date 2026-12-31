import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { bookAppointment } from "../../src/lib/appointments";
import { all, one, run } from "../../src/lib/db";
import { events, everyDay, makeProvider, makeService, makeUser, MONDAY, NOW, refused, row, setNow } from "../helpers/fixtures";

beforeEach(() => setNow(NOW));
const TAKEN = /no longer free/;

test("a valid booking saves the appointment, history, notifications and email", () => {
  const p = makeProvider(), c = makeUser("client");
  const id = bookAppointment(c, makeService(p, 60), MONDAY, "09:30", "  First visit  ");
  const a = row(id);
  assert.deepEqual([a.status, a.start_at, a.end_at, a.notes, a.client_id, a.provider_id], ["booked", `${MONDAY}T09:30`, `${MONDAY}T10:30`, "First visit", c.id, p.id]);
  assert.match(a.reference_code, /^APT-[A-Z2-9]{6}$/);
  assert.deepEqual(events(id), ["created"]);
  assert.deepEqual(all<{ user_id: number }>("SELECT user_id FROM notifications WHERE link = ? ORDER BY id", `/appointments/${id}`).map((r) => r.user_id), [c.id, p.id]);
  assert.equal(one<{ n: number }>("SELECT COUNT(*) AS n FROM email_outbox WHERE to_email = ?", c.email)!.n, 1);
});
test("an empty note is stored as no note", () => {
  assert.equal(row(bookAppointment(makeUser("client"), makeService(makeProvider()), MONDAY, "09:00", "   ")).notes, null);
});
test("the same or an overlapping time is refused for a second client", () => {
  const p = makeProvider(), s30 = makeService(p), s60 = makeService(p, 60);
  bookAppointment(makeUser("client"), s30, MONDAY, "10:00", "");
  refused(() => bookAppointment(makeUser("client"), s30, MONDAY, "10:00", ""), TAKEN);
  refused(() => bookAppointment(makeUser("client"), s60, MONDAY, "09:30", ""), TAKEN);
});
test("back-to-back bookings are allowed", () => {
  const s = makeService(makeProvider());
  for (const t of ["10:00", "09:30", "10:30"]) assert.ok(bookAppointment(makeUser("client"), s, MONDAY, t, ""));
});
test("a client cannot hold two overlapping bookings with different providers", () => {
  const c = makeUser("client");
  bookAppointment(c, makeService(makeProvider(), 60), MONDAY, "10:00", "");
  refused(() => bookAppointment(c, makeService(makeProvider()), MONDAY, "10:30", ""), TAKEN);
  assert.ok(bookAppointment(c, makeService(makeProvider()), MONDAY, "11:00", ""));
});
test("times outside the rules are refused", () => {
  const c = makeUser("client"), s = makeService(makeProvider(everyDay("09:00", "12:00")));
  for (const [date, time] of [["2026-03-01", "09:00"], ["2026-04-02", "09:00"], [MONDAY, "08:30"], [MONDAY, "12:00"], [MONDAY, "09:10"]]) refused(() => bookAppointment(c, s, date, time, ""), TAKEN);
});
test("missing or malformed dates and times are refused", () => {
  const c = makeUser("client"), s = makeService(makeProvider());
  for (const [date, time] of [["", "09:00"], ["next week", "09:00"], ["2026-3-9", "09:00"], [MONDAY, ""], [MONDAY, "24:00"], [MONDAY, "9am"]]) refused(() => bookAppointment(c, s, date, time, ""), /pick a date and a time/);
});
test("a hidden or unknown service cannot be booked", () => {
  const s = makeService(makeProvider());
  run("UPDATE services SET is_active = 0 WHERE id = ?", s);
  for (const id of [s, 999999, NaN]) refused(() => bookAppointment(makeUser("client"), id, MONDAY, "09:00", ""), /service is not available/);
});
test("D2: a deactivated provider cannot be booked, and can be again once reactivated", () => {
  const p = makeProvider(), s = makeService(p), c = makeUser("client");
  run("UPDATE users SET is_active = 0 WHERE id = ?", p.id);
  refused(() => bookAppointment(c, s, MONDAY, "09:00", ""), /provider is not available/);
  run("UPDATE users SET is_active = 1 WHERE id = ?", p.id);
  assert.ok(bookAppointment(c, s, MONDAY, "09:00", ""));
});
test("D4: a 500-character note is accepted and 501 is refused", () => {
  const s = makeService(makeProvider());
  assert.equal(row(bookAppointment(makeUser("client"), s, MONDAY, "09:00", "x".repeat(500))).notes!.length, 500);
  refused(() => bookAppointment(makeUser("client"), s, MONDAY, "09:30", "x".repeat(501)), /500 characters/);
});
test("D4: line breaks count once, as they do in the browser", () => {
  // Browsers submit "\r\n" for a line break that maxLength counts as one character.
  const lines = (last: string) => ("x".repeat(49) + "\r\n").repeat(9) + last;
  const s = makeService(makeProvider());
  assert.equal(row(bookAppointment(makeUser("client"), s, MONDAY, "09:00", lines("y".repeat(50)))).notes!.length, 500);
  refused(() => bookAppointment(makeUser("client"), s, MONDAY, "09:30", lines("y".repeat(51))), /500 characters/);
});
test("D5: dates that do not exist are refused with a clear message", () => {
  const c = makeUser("client"), s = makeService(makeProvider(everyDay("09:00", "12:00")));
  for (const date of ["2026-04-00", "2026-03-32", "2026-02-30", "2026-04-31", "2026-13-01", "2026-00-10", "2026-02-29"]) refused(() => bookAppointment(c, s, date, "09:00", ""), /pick a date and a time/);
});
