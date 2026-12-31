import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { bookAppointment, countAppointments, getAppointment, listAppointments, rescheduleAppointment } from "../../src/lib/appointments";
import { one, run } from "../../src/lib/db";
import { runReminders } from "../../src/lib/reminders";
import { SCHEMA_SQL } from "../../src/lib/schema";
import { upgradeDatabase } from "../../src/lib/upgrade";
import { everyDay, makeProvider, makeService, makeUser, NOW, setNow } from "../helpers/fixtures";

const rename = (service: number, name: string) => run("UPDATE services SET name = ? WHERE id = ?", name, service);

test("D19: renaming a service leaves existing appointments with the name they were booked under", () => {
  setNow(NOW);
  const provider = makeProvider(everyDay("08:00", "18:00"));
  const client = makeUser("client");
  const service = makeService(provider);
  rename(service, "Old name");
  const before = bookAppointment(client, service, "2026-03-03", "09:00", "");
  rename(service, "New name");
  const after = bookAppointment(client, service, "2026-03-04", "09:00", "");
  assert.deepEqual([before, after].map((id) => getAppointment(id)!.service_name), ["Old name", "New name"]);
  rescheduleAppointment(client, before, "2026-03-05", "09:00");
  assert.equal(getAppointment(before)!.service_name, "Old name", "also after it moves");
});

test("D19: lists, search and reminders use the name on the appointment", () => {
  setNow(NOW);
  const provider = makeProvider(everyDay("08:00", "18:00"));
  const client = makeUser("client");
  const service = makeService(provider);
  rename(service, "Eye test");
  bookAppointment(client, service, "2026-03-02", "17:00", "");
  rename(service, "Vision check");
  assert.equal(listAppointments(client, "all", "", "Eye test")[0].service_name, "Eye test");
  assert.equal(countAppointments(client, "all", "", "Vision check"), 0);
  runReminders();
  assert.match(one<{ message: string }>("SELECT message FROM notifications WHERE user_id = ? AND title LIKE 'Reminder%'", client.id)!.message, /^Eye test with/);
});

/** A database as the previous version left it, with one appointment. */
function previousVersion() {
  const db = new DatabaseSync(":memory:");
  const old = SCHEMA_SQL.replace(/  service_name +TEXT,\n/, "");
  assert.notEqual(old, SCHEMA_SQL);
  db.exec(old);
  db.exec(`INSERT INTO users(id, full_name, email, password_hash, role) VALUES (1, 'C', 'c@example.test', 'x', 'client'), (2, 'P', 'p@example.test', 'x', 'provider');
    INSERT INTO services(id, provider_id, name, duration_minutes) VALUES (1, 2, 'Consultation', 30);
    INSERT INTO appointments(reference_code, client_id, provider_id, service_id, start_at, end_at, status, notes) VALUES ('APT-OLD', 1, 2, 1, '2026-01-05T09:00', '2026-01-05T09:30', 'completed', 'Kept');
    INSERT INTO appointment_events(appointment_id, event_type) VALUES (1, 'created');`);
  return db;
}

test("D19: an existing database is upgraded in place, keeps its records, and can be opened again", () => {
  const db = previousVersion();
  const read = () => ({ ...db.prepare("SELECT * FROM appointments").get() });
  const before = read();
  upgradeDatabase(db);
  assert.deepEqual(read(), { ...before, service_name: "Consultation" });
  assert.equal((db.prepare("SELECT COUNT(*) AS n FROM appointment_events").get() as { n: number }).n, 1);
  assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), []);
  db.exec("UPDATE services SET name = 'Renamed'");
  upgradeDatabase(db);
  assert.equal(read().service_name, "Consultation", "a later start must not overwrite the kept name");
  db.close();
});

test("D19: a record written without a name still shows one, and is completed at the next start", () => {
  const db = previousVersion();
  upgradeDatabase(db);
  db.exec("INSERT INTO appointments(reference_code, client_id, provider_id, service_id, start_at, end_at) VALUES ('APT-LATE', 1, 2, 1, '2026-02-05T09:00', '2026-02-05T09:30')");
  upgradeDatabase(db);
  assert.equal((db.prepare("SELECT service_name AS n FROM appointments WHERE reference_code = 'APT-LATE'").get() as { n: string }).n, "Consultation");
  db.close();

  setNow(NOW);
  const provider = makeProvider();
  const service = makeService(provider);
  rename(service, "Present name");
  const id = Number(run("INSERT INTO appointments(reference_code, client_id, provider_id, service_id, start_at, end_at) VALUES ('APT-NONAME', ?, ?, ?, '2026-02-02T09:00', '2026-02-02T09:30')", makeUser("client").id, provider.id, service).lastInsertRowid);
  assert.equal(getAppointment(id)!.service_name, "Present name");
});
