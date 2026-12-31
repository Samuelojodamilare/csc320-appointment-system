// Runs one database action in its own process, for race and freeze tests.
import { bookAppointment } from "../../src/lib/appointments";
import { getDb, one, run } from "../../src/lib/db";
import { runReminders } from "../../src/lib/reminders";
import { getAvailableSlots } from "../../src/lib/slots";
import { addDays, todayLocal } from "../../src/lib/time";
import type { User } from "../../src/lib/types";

const job = JSON.parse(process.argv[2]);
getDb();

function work(): unknown {
  if (job.action === "book") {
    const user = one<User>("SELECT * FROM users WHERE id = ?", job.clientId)!;
    return bookAppointment(user, job.serviceId, job.date, job.time, "");
  }
  if (job.action === "remind") return runReminders();
  if (job.action === "slots") {
    // Uses this process's own temporary database with its demo data.
    run("UPDATE settings SET value = ? WHERE key = 'slot_interval_minutes'", job.interval);
    let date = addDays(todayLocal(), 7);
    let result = getAvailableSlots({ providerId: 2, durationMinutes: 30, date });
    while (!result.slots.length) result = getAvailableSlots({ providerId: 2, durationMinutes: 30, date: (date = addDays(date, 1)) });
    return result.slots.length;
  }
  throw new Error("unknown action");
}

process.once("message", () => {
  let reply: { ok: boolean; value: unknown };
  try {
    reply = { ok: true, value: work() };
  } catch (e) {
    reply = { ok: false, value: String((e as Error).message) };
  }
  process.send!(reply, () => process.disconnect());
});
process.send!("ready");
