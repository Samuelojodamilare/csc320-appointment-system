import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { bookAppointment, cancelAppointment } from "../../src/lib/appointments";
import { run } from "../../src/lib/db";
import { getAvailableSlots } from "../../src/lib/slots";
import { everyDay, makeProvider, makeService, makeUser, MONDAY, NOW, setNow, TODAY } from "../helpers/fixtures";
import { race } from "../helpers/race";

beforeEach(() => setNow(NOW));
const slots = (providerId: number, date = MONDAY, durationMinutes = 30, clientId?: number) => getAvailableSlots({ providerId, date, durationMinutes, clientId }).slots;

test("offers every start time that fits inside working hours", () => {
  assert.deepEqual(slots(makeProvider().id), ["09:00", "09:30", "10:00", "10:30", "11:00", "11:30"]);
});
test("the last slot ends exactly when the window closes", () => {
  assert.deepEqual(slots(makeProvider().id, MONDAY, 60), ["09:00", "09:30", "10:00", "10:30", "11:00"]);
  assert.deepEqual(slots(makeProvider().id, MONDAY, 180), ["09:00"]);
  assert.deepEqual(slots(makeProvider().id, MONDAY, 181), []);
});
test("several windows in a day are used and never bridged", () => {
  const p = makeProvider([[1, "09:00", "10:00"], [1, "10:30", "11:30"]]);
  assert.deepEqual(slots(p.id, MONDAY, 60), ["09:00", "10:30"]);
});
test("a day without working hours has no slots", () => {
  const r = getAvailableSlots({ providerId: makeProvider().id, durationMinutes: 30, date: "2026-03-10" });
  assert.deepEqual(r.slots, []);
  assert.match(r.reason!, /does not work/);
});
test("a day off has no slots and other days are unaffected", () => {
  const p = makeProvider();
  run("INSERT INTO time_off(provider_id, off_date, reason) VALUES (?, ?, 'Training')", p.id, MONDAY);
  const r = getAvailableSlots({ providerId: p.id, durationMinutes: 30, date: MONDAY });
  assert.deepEqual(r.slots, []);
  assert.match(r.reason!, /not available.*Training/);
  assert.equal(slots(p.id, "2026-03-16").length, 6);
});
test("minimum notice: exactly 60 minutes is allowed, 59 is not", () => {
  const p = makeProvider();
  assert.equal(slots(p.id, TODAY)[0], "09:00");
  setNow("2026-03-02T08:01");
  assert.equal(slots(p.id, TODAY)[0], "09:30");
});
test("booking horizon: day 30 is open, day 31 is not, yesterday is not", () => {
  const p = makeProvider(everyDay("09:00", "10:00"));
  assert.equal(slots(p.id, "2026-04-01").length, 2);
  assert.match(getAvailableSlots({ providerId: p.id, durationMinutes: 30, date: "2026-04-02" }).reason!, /30 days ahead/);
  assert.match(getAvailableSlots({ providerId: p.id, durationMinutes: 30, date: "2026-03-01" }).reason!, /has passed/);
});
test("booked time is removed, neighbours stay, cancelling frees it", () => {
  const p = makeProvider(), c = makeUser("client");
  const id = bookAppointment(c, makeService(p), MONDAY, "10:00", "");
  assert.deepEqual(slots(p.id), ["09:00", "09:30", "10:30", "11:00", "11:30"]);
  assert.deepEqual(slots(p.id, MONDAY, 60), ["09:00", "10:30", "11:00"]);
  cancelAppointment(c, id, "Not needed");
  assert.ok(slots(p.id).includes("10:00"));
});
test("a client's own booking elsewhere hides the time for that client only", () => {
  const a = makeProvider(), b = makeProvider(), c = makeUser("client");
  bookAppointment(c, makeService(a), MONDAY, "10:00", "");
  assert.ok(!slots(b.id, MONDAY, 30, c.id).includes("10:00"));
  assert.ok(slots(b.id, MONDAY, 30, makeUser("client").id).includes("10:00"));
});
test("D1: an unsafe slot gap already in the database cannot freeze the app", async () => {
  const values = ["0", "0.5", "", "-5", "abc"];
  const replies = await race(values.map((interval) => ({ action: "slots", interval })), { timeout: 5000 });
  replies.forEach((r, i) => assert.ok(r.ok && Number(r.value) > 0, `slot gap "${values[i]}": ${r.value}`));
});
