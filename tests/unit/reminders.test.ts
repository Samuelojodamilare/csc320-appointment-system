import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { bookAppointment, cancelAppointment, rescheduleAppointment } from "../../src/lib/appointments";
import { all, one } from "../../src/lib/db";
import { runReminders } from "../../src/lib/reminders";
import { events, makeProvider, makeService, makeUser, MONDAY, NOW, setNow, setSetting } from "../helpers/fixtures";

beforeEach(() => {
  setNow(NOW);
  setSetting("reminder_hours", "24,1");
});
const log = (id: number) => all<{ h: string }>("SELECT hours_before || ':' || status AS h FROM reminders WHERE appointment_id = ? ORDER BY hours_before DESC", id).map((r) => r.h);
function booking(time = "10:00") {
  const provider = makeProvider(), client = makeUser("client");
  return { provider, client, id: bookAppointment(client, makeService(provider), MONDAY, time, "") };
}
const DAY_BEFORE = "2026-03-08";

test("the 24-hour reminder starts at exactly 24 hours, not a minute earlier", () => {
  const { id } = booking();
  setNow(`${DAY_BEFORE}T09:59`);
  runReminders();
  assert.deepEqual(log(id), []);
  setNow(`${DAY_BEFORE}T10:00`);
  runReminders();
  assert.deepEqual(log(id), ["24:sent"]);
});
test("both people are notified, the client is emailed, and repeats send nothing", () => {
  const { id, client, provider } = booking();
  setNow(`${DAY_BEFORE}T12:00`);
  for (let i = 0; i < 3; i++) runReminders();
  const sent = (sql: string, v: string | number) => one<{ n: number }>(sql, v)!.n;
  for (const u of [client, provider]) assert.equal(sent("SELECT COUNT(*) AS n FROM notifications WHERE title LIKE 'Reminder%' AND user_id = ?", u.id), 1);
  assert.equal(sent("SELECT COUNT(*) AS n FROM email_outbox WHERE subject LIKE 'Reminder%' AND to_email = ?", client.email), 1);
  assert.equal(events(id).filter((e) => e === "reminder_sent").length, 1);
});
test("the 1-hour reminder follows separately", () => {
  const { id } = booking();
  setNow(`${DAY_BEFORE}T12:00`);
  runReminders();
  setNow(`${MONDAY}T09:00`);
  runReminders();
  runReminders();
  assert.deepEqual(log(id), ["24:sent", "1:sent"]);
});
test("when only the short reminder is still useful, the long one is skipped", () => {
  const { id } = booking();
  setNow(`${MONDAY}T09:30`);
  runReminders();
  assert.deepEqual(log(id), ["24:skipped", "1:sent"]);
});
test("cancelled and started appointments get no reminder", () => {
  const a = booking(), b = booking();
  cancelAppointment(a.client, a.id, "x");
  setNow(`${MONDAY}T10:00`);
  runReminders();
  assert.deepEqual([log(a.id), log(b.id)], [[], []]);
});
test("a rescheduled appointment is reminded again for its new time", () => {
  const { id, client } = booking();
  setNow(`${DAY_BEFORE}T12:00`);
  runReminders();
  rescheduleAppointment(client, id, MONDAY, "11:00");
  assert.deepEqual(log(id), []);
  runReminders();
  assert.deepEqual(log(id), ["24:sent"]);
});
test("D1: unsafe reminder hours already in the database are ignored", () => {
  const { id } = booking();
  setSetting("reminder_hours", "999999999999999,0,1.5,24");
  setNow(`${DAY_BEFORE}T12:00`);
  runReminders();
  assert.deepEqual(log(id), ["24:sent"]);
});
