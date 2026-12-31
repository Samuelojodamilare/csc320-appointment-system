import { BOOKED_SERVICE_NAME } from "./appointments";
import { all, transaction } from "./db";
import { logEvent, notify, queueEmail } from "./notify";
import { getReminderHours } from "./settings";
import { addMinutes, formatDateTime, minutesBetween, nowLocal } from "./time";

interface DueRow {
  id: number;
  reference_code: string;
  start_at: string;
  client_id: number;
  provider_id: number;
  client_name: string;
  client_email: string;
  provider_name: string;
  service_name: string;
}

/**
 * Sends due reminders. With reminder hours [1, 24], an appointment that is
 * between 1 and 24 hours away gets the 24-hour reminder, and one that is less
 * than an hour away gets the 1-hour reminder. Each reminder is recorded in the
 * reminders table so it is never sent twice; larger reminders that were missed
 * (for example a booking made 30 minutes ahead) are recorded as "skipped".
 * Called by the cron endpoint, the Admin "Run reminders now" button, and
 * whenever a dashboard loads.
 */
export function runReminders(): number {
  const hours = getReminderHours();
  if (hours.length === 0) return 0;
  const now = nowLocal();
  const until = addMinutes(now, hours[hours.length - 1] * 60);
  const due = all<DueRow>(
    `SELECT a.id, a.reference_code, a.start_at, a.client_id, a.provider_id,
            c.full_name AS client_name, c.email AS client_email,
            p.full_name AS provider_name, ${BOOKED_SERVICE_NAME} AS service_name
     FROM appointments a
     JOIN users c ON c.id = a.client_id
     JOIN users p ON p.id = a.provider_id
     JOIN services s ON s.id = a.service_id
     WHERE a.status = 'booked' AND a.start_at > ? AND a.start_at <= ?`,
    now,
    until,
  );

  let sent = 0;
  for (const a of due) {
    const minsLeft = minutesBetween(now, a.start_at);
    const h = hours.find((x) => minsLeft <= x * 60);
    if (h === undefined) continue;
    transaction((db) => {
      const exists = db.prepare("SELECT 1 FROM reminders WHERE appointment_id = ? AND hours_before = ?").get(a.id, h);
      if (exists) return;
      db.prepare("INSERT INTO reminders(appointment_id, hours_before, status) VALUES (?, ?, 'sent')").run(a.id, h);
      for (const larger of hours.filter((x) => x > h)) {
        db.prepare("INSERT OR IGNORE INTO reminders(appointment_id, hours_before, status) VALUES (?, ?, 'skipped')").run(a.id, larger);
      }
      const when = formatDateTime(a.start_at);
      notify(db, a.client_id, "Reminder: upcoming appointment", `${a.service_name} with ${a.provider_name} starts ${when}.`, `/appointments/${a.id}`);
      notify(db, a.provider_id, "Reminder: upcoming appointment", `${a.client_name} - ${a.service_name} at ${when}.`, `/appointments/${a.id}`);
      queueEmail(
        db,
        a.client_email,
        `Reminder: ${a.service_name} on ${when}`,
        `Hello ${a.client_name},\n\nThis is a reminder of your appointment.\n\nService: ${a.service_name}\nWith: ${a.provider_name}\nWhen: ${when}\nReference: ${a.reference_code}\n\nIf you can no longer attend, please cancel so someone else can use the time.`,
      );
      logEvent(db, a.id, null, "reminder_sent", `${h}-hour reminder sent to ${a.client_name} (in-app and email)`);
      sent++;
    });
  }
  return sent;
}
