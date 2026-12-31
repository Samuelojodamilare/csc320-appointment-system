import assert from "node:assert/strict";
import { test } from "node:test";
import { bookAppointment, cancelAppointment } from "../../src/lib/appointments";
import { blockDay, bookedWithin, findHours, removeHours } from "../../src/lib/availability";
import { one } from "../../src/lib/db";
import { weeklyHours } from "../../src/lib/provider-dashboard";
import { getAvailableSlots } from "../../src/lib/slots";
import { LIMITS } from "../../src/lib/validation";
import { makeProvider, makeService, makeUser, MONDAY, NOW, refused, row, setNow, TODAY } from "../helpers/fixtures";

const blocked = (provider: number, date: string) => one("SELECT 1 FROM time_off WHERE provider_id = ? AND off_date = ?", provider, date) !== undefined;

/** A provider with a morning and an afternoon every Monday. */
function setUp() {
  setNow(NOW);
  const provider = makeProvider([[1, "09:00", "12:00"], [1, "13:00", "17:00"], [2, "09:00", "12:00"]]);
  const client = makeUser("client");
  const service = makeService(provider);
  const book = (date: string, time: string) => bookAppointment(client, service, date, time, "");
  const [morning, afternoon] = weeklyHours(provider.id);
  return { provider, client, book, morning, afternoon };
}

test("a day or hours without bookings close at once", () => {
  const { provider, morning } = setUp();
  assert.deepEqual(blockDay(provider.id, MONDAY, "Away"), { done: true, affected: 0 });
  assert.deepEqual(removeHours(provider.id, morning.id), { done: true, affected: 0 });
  assert.ok(blocked(provider.id, MONDAY));
  assert.equal(findHours(provider.id, morning.id), undefined);
});

test("blocking a day with confirmed appointments changes nothing until they were shown", () => {
  const { provider, client, book } = setUp();
  const kept = [book(MONDAY, "09:00"), book(MONDAY, "14:00")];
  cancelAppointment(client, book(MONDAY, "10:00"), "Busy");
  book("2026-03-10", "09:00"); // another day
  assert.deepEqual(blockDay(provider.id, MONDAY, ""), { done: false, affected: 2 });
  assert.ok(!blocked(provider.id, MONDAY));
  const before = kept.map(row);
  assert.deepEqual(blockDay(provider.id, MONDAY, "", kept), { done: true, affected: 2 });
  assert.ok(blocked(provider.id, MONDAY));
  assert.deepEqual(kept.map(row), before, "the appointments are untouched");
});

test("a booking made while the question is open is shown before closing", () => {
  const { provider, book, morning } = setUp();
  const first = book(MONDAY, "09:00");
  const second = book(MONDAY, "10:00");
  assert.deepEqual(blockDay(provider.id, MONDAY, "", [first]), { done: false, affected: 2 });
  assert.deepEqual(removeHours(provider.id, morning.id, [first]), { done: false, affected: 2 });
  assert.equal(removeHours(provider.id, morning.id, [first, second]).done, true);
});

test("removing hours asks about confirmed appointments inside them, on every coming date", () => {
  const { provider, client, book, morning, afternoon } = setUp();
  const inside = [book(TODAY, "11:30"), book(MONDAY, "09:00"), book("2026-03-16", "11:30")];
  book(MONDAY, "13:00"); // afternoon
  book("2026-03-10", "09:00"); // Tuesday
  cancelAppointment(client, book(MONDAY, "10:00"), "Busy");
  assert.deepEqual(bookedWithin(provider.id, morning).map((a) => a.id), inside);
  assert.deepEqual(removeHours(provider.id, morning.id), { done: false, affected: 3 });
  assert.ok(findHours(provider.id, morning.id));
  const before = inside.map(row);
  assert.equal(removeHours(provider.id, morning.id, inside).done, true);
  assert.deepEqual(inside.map(row), before);
  assert.deepEqual(weeklyHours(provider.id).filter((h) => h.day_of_week === 1).map((h) => h.id), [afternoon.id]);
  assert.ok(getAvailableSlots({ providerId: provider.id, durationMinutes: 30, date: MONDAY }).slots.every((t) => t >= "13:00"), "no new bookings in the removed hours");
});

test("finished appointments do not hold up closing", () => {
  const { provider, book, morning } = setUp();
  book(TODAY, "09:00");
  setNow("2026-03-02T09:31");
  assert.equal(bookedWithin(provider.id, morning).length, 0);
  assert.equal(blockDay(provider.id, TODAY, "").done, true);
});

test("past days, impossible dates, long reasons and repeated blocks are refused", () => {
  const { provider } = setUp();
  refused(() => blockDay(provider.id, "2026-03-01", ""), /has passed/);
  refused(() => blockDay(provider.id, "2026-02-30", ""), /choose a date/);
  refused(() => blockDay(provider.id, MONDAY, "x".repeat(LIMITS.dayOffReason + 1)), /200 characters/);
  blockDay(provider.id, MONDAY, "");
  refused(() => blockDay(provider.id, MONDAY, ""), /already blocked/);
});

test("one provider cannot remove another's hours", () => {
  const { morning } = setUp();
  refused(() => removeHours(makeProvider().id, morning.id, []), /not found/);
  assert.ok(findHours(one<{ p: number }>("SELECT provider_id AS p FROM availability WHERE id = ?", morning.id)!.p, morning.id));
});
