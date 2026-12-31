import assert from "node:assert/strict";
import { test } from "node:test";
import { CalendarCheck } from "lucide-react";
import { bookAppointment } from "../../src/lib/appointments";
import { run } from "../../src/lib/db";
import { calendarPage, calendarWeeks, listBookableServices, nextOpenDays, openCounts, SEARCH_DAYS } from "../../src/lib/openings";
import { bookingPath, safeReturnPath, withReturnPath } from "../../src/lib/return-path";
import { lookFor } from "../../src/lib/service-icons";
import { getAvailableSlots } from "../../src/lib/slots";
import { addDays, dateParts, todayLocal } from "../../src/lib/time";
import { makeProvider, makeService, makeUser, MONDAY, NOW, setNow, TODAY } from "../helpers/fixtures";

const find = (id: number) => listBookableServices().find((s) => s.id === id);

test("only active services of active providers are listed", () => {
  setNow(NOW);
  const p = makeProvider(), a = makeService(p), b = makeService(p);
  assert.ok(find(a) && find(b));
  run("UPDATE services SET is_active = 0 WHERE id = ?", b);
  assert.ok(find(a) && !find(b));
  run("UPDATE users SET is_active = 0 WHERE id = ?", p.id);
  assert.ok(!find(a));
});
test("open days match the booking page and move on as times are taken", () => {
  setNow(NOW);
  const p = makeProvider(), id = makeService(p), service = find(id)!;
  const days = nextOpenDays(service, 3);
  assert.equal(days.length, 3);
  assert.deepEqual(days.map((d) => d.date), [...days.map((d) => d.date)].sort());
  for (const d of days) assert.deepEqual(d.slots, getAvailableSlots({ providerId: p.id, durationMinutes: service.duration_minutes, date: d.date }).slots);
  const taken = days[0].slots[0];
  bookAppointment(makeUser("client"), id, days[0].date, taken, "");
  assert.ok(!nextOpenDays(service, 1)[0].slots.includes(taken) || nextOpenDays(service, 1)[0].date !== days[0].date);
  run("INSERT INTO time_off(provider_id, off_date) VALUES (?, ?)", p.id, days[0].date);
  assert.notEqual(nextOpenDays(service, 1)[0].date, days[0].date);
});
test("a provider without working hours has no open days", () => {
  setNow(NOW);
  const p = makeProvider(), service = find(makeService(p))!;
  run("DELETE FROM availability WHERE provider_id = ?", p.id);
  assert.deepEqual(nextOpenDays(service, 4), []);
  assert.ok(SEARCH_DAYS > 0);
});
test("calendar tiles show the right day", () => assert.deepEqual(dateParts(MONDAY).weekday, "Mon"));

test("only booking pages are accepted as return paths", () => {
  for (const p of ["/book", "/book?service=1", "/book?service=12&date=2026-03-02", "/book?service=12&date=2026-03-02&time=09:30"]) assert.equal(safeReturnPath(p), p);
  for (const p of ["", "/", "/admin", "/book?service=1&time=09:30", "/book?service=1&date=2026-03-02&time=9", "/book?service=1&date=2026-03-02&time=09:30&next=//evil", "//evil.example", "https://evil.example/book", "/book/../admin", "/book?next=//evil", "/book?service=1&date=x", "/book\n", "/\\evil.example", "/book?service=1#x", " /book"]) assert.equal(safeReturnPath(p), null, JSON.stringify(p));
});
test("return paths are encoded", () => {
  assert.equal(withReturnPath("/login", "/book?service=1&date=2026-03-02"), "/login?next=%2Fbook%3Fservice%3D1%26date%3D2026-03-02");
  assert.equal(withReturnPath("/register", null), "/register");
});

test("the landing calendar is whole weeks from Monday and covers the search range", () => {
  const weeks = calendarWeeks();
  const today = todayLocal();
  assert.equal(weeks.length, 35);
  assert.equal(new Date(`${weeks[0]}T00:00:00Z`).getUTCDay(), 1);
  assert.ok(weeks.includes(today) && weeks.includes(addDays(today, SEARCH_DAYS)));
});

test("service icons follow the provider's words and fall back to a calendar", () => {
  assert.notEqual(lookFor("Medical fitness check").icon, lookFor("General medical consultation").icon);
  assert.notEqual(lookFor("Medical fitness check").hue, lookFor("General medical consultation").hue);
  assert.deepEqual(lookFor("Session", "Counselling"), lookFor("Counselling"));
  assert.equal(lookFor("Something else").icon, CalendarCheck);
});

test("calendar pages follow on without gaps and contain their dates", () => {
  const first = calendarWeeks(0), second = calendarWeeks(1);
  assert.equal(addDays(first.at(-1)!, 1), second[0]);
  assert.equal(calendarPage(first[0]), 0);
  assert.equal(calendarPage(first.at(-1)!), 0);
  assert.equal(calendarPage(second[0]), 1);
  assert.equal(calendarPage("2000-01-01"), 0);
});

test("calendar counts match the bookable times, including the client's own clashes", () => {
  setNow(NOW);
  const provider = makeProvider();
  const service = find(makeService(provider))!;
  const other = makeProvider();
  const otherService = makeService(other);
  const client = makeUser("client");
  const count = () => openCounts(service, [TODAY, MONDAY], client.id).get(MONDAY) ?? 0;
  const before = count();
  const { slots } = getAvailableSlots({ providerId: service.provider_id, durationMinutes: service.duration_minutes, date: MONDAY });
  assert.equal(before, slots.length);
  bookAppointment(client, otherService, MONDAY, slots[0], "");
  assert.ok(count() < before);
});

test("booking addresses can be used as return paths", () => {
  assert.equal(bookingPath({}), "/book");
  const path = bookingPath({ service: 3, date: "2027-01-04", time: "09:30" });
  assert.equal(path, "/book?service=3&date=2027-01-04&time=09:30");
  assert.equal(safeReturnPath(path), path);
  assert.equal(safeReturnPath(bookingPath({ service: "3&next=//evil" })), null);
});
