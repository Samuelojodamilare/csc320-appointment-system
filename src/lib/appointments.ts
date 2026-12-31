import { randomInt } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { all, one, transaction } from "./db";
import { logEvent, notify, queueEmail } from "./notify";
import { getNumberSetting } from "./settings";
import { getAvailableSlots } from "./slots";
import { addMinutes, formatDateTime, hours, isValidDate, isValidTime, minutesBetween, nowLocal } from "./time";
import { AppError, type AppointmentRow, type Service, type User } from "./types";
import { LIMITS, limitText } from "./validation";

/** The name the service had when it was booked. The fallback covers a record written by an older version while the app runs. */
export const BOOKED_SERVICE_NAME = "COALESCE(a.service_name, s.name)";

/** The name and length come from the booking itself, so editing a service never changes existing appointments. */
export const APPOINTMENT_SELECT = `
  SELECT a.id, a.reference_code, a.client_id, a.provider_id, a.service_id, a.start_at, a.end_at, a.status,
         a.notes, a.cancel_reason, a.cancelled_by, a.created_at, a.updated_at,
         c.full_name AS client_name, c.email AS client_email,
         p.full_name AS provider_name, p.email AS provider_email,
         ${BOOKED_SERVICE_NAME} AS service_name, CAST(ROUND((julianday(a.end_at) - julianday(a.start_at)) * 1440) AS INTEGER) AS duration_minutes,
         pp.specialty, pp.location
  FROM appointments a
  JOIN users c ON c.id = a.client_id
  JOIN users p ON p.id = a.provider_id
  JOIN services s ON s.id = a.service_id
  LEFT JOIN provider_profiles pp ON pp.user_id = a.provider_id`;

export function getAppointment(id: number): AppointmentRow | undefined {
  return one<AppointmentRow>(`${APPOINTMENT_SELECT} WHERE a.id = ?`, id);
}

export function canView(user: User, a: AppointmentRow): boolean {
  return user.role === "admin" || a.client_id === user.id || a.provider_id === user.id;
}

function newReference(db: DatabaseSync): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  for (;;) {
    let code = "APT-";
    for (let i = 0; i < 6; i++) code += chars[randomInt(chars.length)];
    if (!db.prepare("SELECT 1 FROM appointments WHERE reference_code = ?").get(code)) return code;
  }
}

function checkSlot(providerId: number, duration: number, date: string, time: string, clientId: number, excludeId?: number) {
  if (!isValidDate(date) || !isValidTime(time)) throw new AppError("Please pick a date and a time.");
  if (!one("SELECT 1 FROM users WHERE id = ? AND is_active = 1", providerId)) throw new AppError("This provider is not available for bookings at the moment.");
  const { slots } = getAvailableSlots({ providerId, durationMinutes: duration, date, clientId, excludeAppointmentId: excludeId });
  if (!slots.includes(time)) {
    throw new AppError("Sorry, that time is no longer free. It may have just been booked, or it clashes with another appointment. Please pick another time.");
  }
}

/** Books an appointment after checking for clashes inside one transaction. */
export function bookAppointment(client: User, serviceId: number, date: string, time: string, notes: string): number {
  const note = limitText(notes, LIMITS.note, "the reason for the visit");
  return transaction((db) => {
    const service = db.prepare("SELECT * FROM services WHERE id = ? AND is_active = 1").get(serviceId) as Service | undefined;
    if (!service) throw new AppError("That service is not available.");
    checkSlot(service.provider_id, service.duration_minutes, date, time, client.id);

    const start = `${date}T${time}`;
    const end = addMinutes(start, service.duration_minutes);
    const ref = newReference(db);
    const result = db
      .prepare(
        `INSERT INTO appointments(reference_code, client_id, provider_id, service_id, service_name, start_at, end_at, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(ref, client.id, service.provider_id, service.id, service.name, start, end, note || null);
    const id = Number(result.lastInsertRowid);
    const provider = db.prepare("SELECT full_name, email FROM users WHERE id = ?").get(service.provider_id) as { full_name: string; email: string };

    logEvent(db, id, client.id, "created", `Booked ${service.name} for ${formatDateTime(start)}`);
    notify(db, client.id, "Appointment booked", `${service.name} with ${provider.full_name} on ${formatDateTime(start)} (ref ${ref}).`, `/appointments/${id}`);
    notify(db, service.provider_id, "New booking", `${client.full_name} booked ${service.name} on ${formatDateTime(start)}.`, `/appointments/${id}`);
    queueEmail(
      db,
      client.email,
      `Booking confirmed: ${service.name} on ${formatDateTime(start)}`,
      `Hello ${client.full_name},\n\nYour appointment is confirmed.\n\nService: ${service.name}\nWith: ${provider.full_name}\nWhen: ${formatDateTime(start)}\nReference: ${ref}\n\nYou can cancel or reschedule from "My appointments".`,
    );
    return id;
  });
}

function assertCanChange(user: User, a: AppointmentRow, verb: string) {
  if (!canView(user, a)) throw new AppError("You cannot change this appointment.");
  if (a.status !== "booked") throw new AppError(`Only booked appointments can be ${verb}.`);
  const now = nowLocal();
  if (a.start_at <= now) throw new AppError(`This appointment has already started, so it cannot be ${verb}.`);
  if (user.role === "client") {
    const cutoff = getNumberSetting("cancellation_cutoff_hours");
    if (minutesBetween(now, a.start_at) < cutoff * 60) {
      throw new AppError(`Appointments can only be ${verb} up to ${hours(cutoff)} before the start time. Please contact the provider.`);
    }
  }
}

/** Whether the change and cancel actions would be accepted now. The actions check again. */
export function canChange(user: User, a: AppointmentRow, now = nowLocal()): boolean {
  if (!canView(user, a) || a.status !== "booked" || a.start_at <= now) return false;
  return user.role !== "client" || minutesBetween(now, a.start_at) >= getNumberSetting("cancellation_cutoff_hours") * 60;
}

export function cancelAppointment(user: User, id: number, reasonText: string) {
  transaction((db) => {
    const a = getAppointment(id);
    if (!a) throw new AppError("Appointment not found.");
    assertCanChange(user, a, "cancelled");
    const reason = limitText(reasonText, LIMITS.cancelReason, "the reason for cancelling");
    if (!reason) throw new AppError("Please give a reason for cancelling.");
    db.prepare(
      "UPDATE appointments SET status = 'cancelled', cancel_reason = ?, cancelled_by = ?, updated_at = datetime('now') WHERE id = ?",
    ).run(reason, user.id, id);
    logEvent(db, id, user.id, "cancelled", `Cancelled by ${user.full_name}: ${reason}`);
    const others = [a.client_id, a.provider_id].filter((uid) => uid !== user.id);
    for (const uid of others) {
      notify(db, uid, "Appointment cancelled", `${a.service_name} on ${formatDateTime(a.start_at)} was cancelled by ${user.full_name}. Reason: ${reason}`, `/appointments/${id}`);
    }
    queueEmail(
      db,
      a.client_email,
      `Cancelled: ${a.service_name} on ${formatDateTime(a.start_at)}`,
      `Hello ${a.client_name},\n\nYour appointment ${a.reference_code} (${a.service_name} with ${a.provider_name} on ${formatDateTime(a.start_at)}) has been cancelled.\nReason: ${reason}\n\nYou can book a new time at any point.`,
    );
  });
}

export function rescheduleAppointment(user: User, id: number, date: string, time: string) {
  transaction((db) => {
    const a = getAppointment(id);
    if (!a) throw new AppError("Appointment not found.");
    assertCanChange(user, a, "rescheduled");
    const start = `${date}T${time}`;
    if (start === a.start_at) throw new AppError("Please pick a time that is different from the current one.");
    checkSlot(a.provider_id, a.duration_minutes, date, time, a.client_id, a.id);
    const end = addMinutes(start, a.duration_minutes);
    db.prepare("UPDATE appointments SET start_at = ?, end_at = ?, updated_at = datetime('now') WHERE id = ?").run(start, end, id);
    // Reminders for the old time no longer apply.
    db.prepare("DELETE FROM reminders WHERE appointment_id = ?").run(id);
    logEvent(db, id, user.id, "rescheduled", `Moved from ${formatDateTime(a.start_at)} to ${formatDateTime(start)} by ${user.full_name}`);
    for (const uid of [a.client_id, a.provider_id].filter((x) => x !== user.id)) {
      notify(db, uid, "Appointment rescheduled", `${a.service_name} moved to ${formatDateTime(start)} by ${user.full_name}.`, `/appointments/${id}`);
    }
    queueEmail(
      db,
      a.client_email,
      `Rescheduled: ${a.service_name} now on ${formatDateTime(start)}`,
      `Hello ${a.client_name},\n\nYour appointment ${a.reference_code} with ${a.provider_name} has moved.\nOld time: ${formatDateTime(a.start_at)}\nNew time: ${formatDateTime(start)}`,
    );
  });
}

export function markAppointment(user: User, id: number, outcome: "completed" | "no_show") {
  transaction((db) => {
    const a = getAppointment(id);
    if (!a) throw new AppError("Appointment not found.");
    if (!(user.role === "admin" || a.provider_id === user.id)) throw new AppError("Only the provider or an admin can do this.");
    if (a.status !== "booked") throw new AppError("This appointment is already closed.");
    if (a.start_at > nowLocal()) throw new AppError("You can only mark an appointment after its start time.");
    db.prepare("UPDATE appointments SET status = ?, updated_at = datetime('now') WHERE id = ?").run(outcome, id);
    logEvent(db, id, user.id, outcome, outcome === "completed" ? `Marked completed by ${user.full_name}` : `Marked as no-show by ${user.full_name}`);
    if (outcome === "completed") {
      notify(db, a.client_id, "Appointment completed", `Thank you for attending ${a.service_name} with ${a.provider_name}.`, `/appointments/${id}`);
    }
  });
}

/** How many appointments a client still has ahead, including one in progress. */
export const countUpcoming = (clientId: number, now = nowLocal()) =>
  one<{ n: number }>("SELECT COUNT(*) AS n FROM appointments WHERE client_id = ? AND status = 'booked' AND end_at >= ?", clientId, now)!.n;

/** How many booked appointments a provider has after today. */
export const countAfterToday = (providerId: number, today = nowLocal().slice(0, 10)) =>
  one<{ n: number }>("SELECT COUNT(*) AS n FROM appointments WHERE provider_id = ? AND status = 'booked' AND substr(start_at, 1, 10) > ?", providerId, today)!.n;

/** Finished but still "booked": the client's attendance has not been recorded. Takes the present time. */
export const awaitingOutcome = (table = "") => `${table}status = 'booked' AND ${table}end_at < ?`;

export const PAGE_SIZE = 20;

/** What a list shows: only the user's own records, unless they are an administrator. */
function listFilter(user: User, view: string, status: string, q: string) {
  const where = ["1 = 1"];
  const params: (string | number)[] = [];
  if (user.role !== "admin") {
    where.push(user.role === "client" ? "a.client_id = ?" : "a.provider_id = ?");
    params.push(user.id);
  }
  if (view === "upcoming") {
    where.push("a.status = 'booked' AND a.end_at >= ?");
    params.push(nowLocal());
  } else if (view === "history") {
    where.push("(a.status <> 'booked' OR a.end_at < ?)");
    params.push(nowLocal());
  }
  if (status && ["booked", "completed", "cancelled", "no_show"].includes(status)) {
    where.push("a.status = ?");
    params.push(status);
  }
  if (q.trim()) {
    where.push(`(a.reference_code LIKE ? OR c.full_name LIKE ? OR p.full_name LIKE ? OR ${BOOKED_SERVICE_NAME} LIKE ?)`);
    const like = `%${q.trim()}%`;
    params.push(like, like, like, like);
  }
  return { where: where.join(" AND "), params };
}

export function countAppointments(user: User, view: string, status: string, q: string): number {
  const { where, params } = listFilter(user, view, status, q);
  return one<{ n: number }>(`SELECT COUNT(*) AS n FROM (${APPOINTMENT_SELECT} WHERE ${where})`, ...params)!.n;
}

/** One page of the list. The id settles ties, so no record is repeated or missed between pages. */
export function listAppointments(user: User, view: string, status: string, q: string, page = 1): AppointmentRow[] {
  const { where, params } = listFilter(user, view, status, q);
  const direction = view === "upcoming" ? "ASC" : "DESC";
  return all<AppointmentRow>(
    `${APPOINTMENT_SELECT} WHERE ${where} ORDER BY a.start_at ${direction}, a.id ${direction} LIMIT ? OFFSET ?`,
    ...params,
    PAGE_SIZE,
    (page - 1) * PAGE_SIZE,
  );
}
