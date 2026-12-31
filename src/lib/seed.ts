import type { DatabaseSync } from "node:sqlite";
import { hashPassword } from "./password";
import { DEFAULT_SETTINGS } from "./settings";
import { addDays, addMinutes, dayOfWeek, todayLocal } from "./time";
import { AppError } from "./types";
import { validateAccount } from "./validation";

/**
 * Creates the first administrator from INITIAL_ADMIN_EMAIL and
 * INITIAL_ADMIN_PASSWORD, but only while the database has no administrator.
 * An existing account is never changed or promoted.
 */
export function createInitialAdmin(db: DatabaseSync) {
  const given = { email: process.env.INITIAL_ADMIN_EMAIL ?? "", password: process.env.INITIAL_ADMIN_PASSWORD ?? "" };
  if (!given.email.trim() || !given.password.trim()) return;
  if (db.prepare("SELECT 1 FROM users WHERE role = 'admin'").get()) return;
  try {
    const { fullName, email, password } = validateAccount({ fullName: "Administrator", phone: "", ...given });
    if (db.prepare("SELECT 1 FROM users WHERE email = ?").get(email)) throw new AppError("an account with that email already exists.");
    db.prepare("INSERT INTO users(full_name, email, password_hash, role) VALUES (?, ?, ?, 'admin')").run(fullName, email, hashPassword(password));
    console.log("The first administrator account was created. You can now remove INITIAL_ADMIN_PASSWORD from .env.local.");
  } catch (e) {
    if (!(e instanceof AppError)) throw e;
    console.warn(`The first administrator account was not created: ${e.message}`);
  }
}

/**
 * Fills an empty database with demo data for demonstrations (DEMO_MODE=true). Every demo account uses the password "password123".
 */
export function seedDatabase(db: DatabaseSync) {
  const pw = hashPassword("password123");
  const insertUser = db.prepare("INSERT INTO users(full_name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)");
  const user = (name: string, email: string, phone: string, role: string) =>
    Number(insertUser.run(name, email, phone, pw, role).lastInsertRowid);

  db.exec("BEGIN");
  try {
    for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) {
      db.prepare("INSERT OR IGNORE INTO settings(key, value) VALUES (?, ?)").run(k, v);
    }

    user("System Administrator", "admin@demo.test", "08010000000", "admin");
    const obi = user("Dr. Amaka Obi", "dr.obi@demo.test", "08020000001", "provider");
    const bakare = user("Mr. Tunde Bakare", "t.bakare@demo.test", "08020000002", "provider");
    const yusuf = user("Mrs. Halima Yusuf", "h.yusuf@demo.test", "08020000003", "provider");
    const chidi = user("Chidi Eze", "client@demo.test", "08030000001", "client");
    const fatima = user("Fatima Bello", "fatima@demo.test", "08030000002", "client");

    const profile = db.prepare("INSERT INTO provider_profiles(user_id, specialty, bio, location) VALUES (?, ?, ?, ?)");
    profile.run(obi, "Medical Officer", "General health checks and consultations.", "Health Centre, Room 4");
    profile.run(bakare, "Student Counsellor", "Personal, academic and career counselling.", "Counselling Unit, Block B");
    profile.run(yusuf, "Academic Adviser", "Course registration and academic planning.", "Faculty Office, Room 12");

    const service = db.prepare("INSERT INTO services(provider_id, name, description, duration_minutes) VALUES (?, ?, ?, ?)");
    const consult = Number(service.run(obi, "General consultation", "See the medical officer about a health concern.", 30).lastInsertRowid);
    service.run(obi, "Medical fitness check", "Fitness certificate for sports or hostel.", 60);
    const counsel = Number(service.run(bakare, "Counselling session", "A private one-to-one session.", 60).lastInsertRowid);
    const advising = Number(service.run(yusuf, "Course advising", "Plan your courses and check your progress.", 30).lastInsertRowid);

    const avail = db.prepare("INSERT INTO availability(provider_id, day_of_week, start_time, end_time) VALUES (?, ?, ?, ?)");
    for (let d = 1; d <= 5; d++) {
      avail.run(obi, d, "09:00", "13:00");
      avail.run(obi, d, "14:00", "17:00");
      avail.run(bakare, d, "10:00", "16:00");
      avail.run(yusuf, d, "09:00", "12:00");
    }
    avail.run(obi, 6, "10:00", "14:00");
    avail.run(obi, 0, "10:00", "14:00");

    const today = todayLocal();
    // Next weekday on or after a date.
    const weekday = (date: string) => {
      let d = date;
      while (dayOfWeek(d) === 0 || dayOfWeek(d) === 6) d = addDays(d, 1);
      return d;
    };
    db.prepare("INSERT INTO time_off(provider_id, off_date, reason) VALUES (?, ?, ?)").run(yusuf, weekday(addDays(today, 8)), "Faculty board meeting");

    let n = 0;
    const appt = (client: number, provider: number, svc: number, start: string, mins: number, status: string, notes: string | null, cancelReason: string | null = null) => {
      n++;
      const ref = `APT-DEMO${String(n).padStart(2, "0")}`;
      const id = Number(
        db
          .prepare(
            `INSERT INTO appointments(reference_code, client_id, provider_id, service_id, service_name, start_at, end_at, status, notes, cancel_reason, cancelled_by)
             VALUES (?, ?, ?, ?, (SELECT name FROM services WHERE id = ?), ?, ?, ?, ?, ?, ?)`,
          )
          .run(ref, client, provider, svc, svc, start, addMinutes(start, mins), status, notes, cancelReason, cancelReason ? client : null).lastInsertRowid,
      );
      const ev = db.prepare("INSERT INTO appointment_events(appointment_id, actor_id, event_type, details) VALUES (?, ?, ?, ?)");
      ev.run(id, client, "created", "Booked online (demo data)");
      if (status === "completed") ev.run(id, provider, "completed", "Marked completed by provider (demo data)");
      if (status === "no_show") ev.run(id, provider, "no_show", "Marked as no-show by provider (demo data)");
      if (status === "cancelled") ev.run(id, client, "cancelled", `Cancelled by client: ${cancelReason}`);
      return id;
    };

    // Past appointments for the history pages.
    appt(chidi, obi, consult, `${addDays(today, -14)}T10:00`, 30, "completed", "Recurring headache");
    appt(chidi, yusuf, advising, `${weekday(addDays(today, -10))}T09:30`, 30, "completed", "Second semester course form");
    appt(fatima, bakare, counsel, `${weekday(addDays(today, -6))}T11:00`, 60, "no_show", null);
    appt(chidi, bakare, counsel, `${weekday(addDays(today, -3))}T14:00`, 60, "cancelled", null, "Clashed with a test");
    appt(fatima, obi, consult, `${addDays(today, -2)}T11:30`, 30, "completed", "Follow-up visit");

    // A past booking the provider has not closed yet (shows the "mark completed / no-show" step).
    appt(fatima, obi, consult, `${addDays(today, -1)}T12:00`, 30, "booked", "Sore throat");

    // Upcoming appointments. The first one falls within 24 hours, so the
    // reminder job has something to send when the app first loads.
    appt(chidi, obi, consult, `${addDays(today, 1)}T10:30`, 30, "booked", "Malaria test results");
    appt(fatima, bakare, counsel, `${weekday(addDays(today, 2))}T11:00`, 60, "booked", null);
    appt(chidi, yusuf, advising, `${weekday(addDays(today, 4))}T10:00`, 30, "booked", "Carry-over course question");
    appt(fatima, obi, consult, `${weekday(addDays(today, 5))}T15:00`, 30, "booked", null);

    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}
