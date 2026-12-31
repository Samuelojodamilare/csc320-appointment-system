import assert from "node:assert/strict";
import { test } from "node:test";
import { CalendarCheck } from "lucide-react";
import { bookAppointment } from "../../src/lib/appointments";
import { run } from "../../src/lib/db";
import { calendarWeeks, listBookableServices, nextOpenDays, SEARCH_DAYS } from "../../src/lib/openings";
import { safeReturnPath, withReturnPath } from "../../src/lib/return-path";
import { iconFor } from "../../src/lib/service-icons";
import { getAvailableSlots } from "../../src/lib/slots";
import { addDays, dateParts, todayLocal } from "../../src/lib/time";
import { makeProvider, makeService, makeUser, MONDAY, NOW, setNow } from "../helpers/fixtures";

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
  assert.notEqual(iconFor("Medical fitness check"), iconFor("General medical consultation"));
  assert.equal(iconFor("Something else"), CalendarCheck);
});
