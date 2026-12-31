import { APPOINTMENT_SELECT } from "./appointments";
import { all, one, transaction } from "./db";
import type { HoursWindow } from "./provider-dashboard";
import { isValidDate, nowLocal, todayLocal } from "./time";
import { AppError, type AppointmentRow } from "./types";
import { LIMITS, limitText } from "./validation";

// Closing time that is already booked never cancels anything. The provider first
// sees which confirmed appointments are affected and has to agree.

/** Confirmed appointments on a day that have not finished. */
export const bookedOn = (providerId: number, date: string, now = nowLocal()) =>
  all<AppointmentRow>(`${APPOINTMENT_SELECT} WHERE a.provider_id = ? AND a.status = 'booked' AND a.end_at >= ? AND substr(a.start_at, 1, 10) = ? ORDER BY a.start_at, a.id`, providerId, now, date);

export const findHours = (providerId: number, id: number) =>
  one<HoursWindow>("SELECT id, day_of_week, start_time, end_time FROM availability WHERE id = ? AND provider_id = ?", id, providerId);

/** Confirmed appointments that have not finished and fall within weekly hours, on any date. */
export const bookedWithin = (providerId: number, w: HoursWindow, now = nowLocal()) =>
  all<AppointmentRow>(
    `${APPOINTMENT_SELECT} WHERE a.provider_id = ? AND a.status = 'booked' AND a.end_at >= ?
       AND CAST(strftime('%w', a.start_at) AS INTEGER) = ? AND substr(a.start_at, 12) < ? AND substr(a.end_at, 12) > ?
     ORDER BY a.start_at, a.id`,
    providerId,
    now,
    w.day_of_week,
    w.end_time,
    w.start_time,
  );

export interface Closing {
  /** False when the provider has not yet seen every affected appointment; nothing was changed. */
  done: boolean;
  affected: number;
}

/** "seen" holds the ids of the affected appointments the provider was shown. */
const allSeen = (affected: AppointmentRow[], seen: number[]) => affected.every((a) => seen.includes(a.id));

/** Blocks a day for new bookings. */
export function blockDay(providerId: number, date: string, reasonText: string, seen: number[] = []): Closing {
  if (!isValidDate(date)) throw new AppError("Please choose a date.");
  if (date < todayLocal()) throw new AppError("That date has passed. Please choose today or a later date.");
  const reason = limitText(reasonText, LIMITS.dayOffReason, "the reason");
  return transaction((db) => {
    if (one("SELECT 1 FROM time_off WHERE provider_id = ? AND off_date = ?", providerId, date)) throw new AppError("That day is already blocked.");
    const affected = bookedOn(providerId, date);
    const done = allSeen(affected, seen);
    if (done) db.prepare("INSERT INTO time_off(provider_id, off_date, reason) VALUES (?, ?, ?)").run(providerId, date, reason || null);
    return { done, affected: affected.length };
  });
}

/** Removes weekly hours. */
export function removeHours(providerId: number, id: number, seen: number[] = []): Closing {
  return transaction((db) => {
    const hours = findHours(providerId, id);
    if (!hours) throw new AppError("Those working hours were not found. They may already have been removed.");
    const affected = bookedWithin(providerId, hours);
    const done = allSeen(affected, seen);
    if (done) db.prepare("DELETE FROM availability WHERE id = ? AND provider_id = ?").run(id, providerId);
    return { done, affected: affected.length };
  });
}
