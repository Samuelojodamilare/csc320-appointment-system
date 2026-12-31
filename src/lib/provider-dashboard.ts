import { APPOINTMENT_SELECT, awaitingOutcome } from "./appointments";
import { all, one } from "./db";
import { addDays, DAY_NAMES, dayOfWeek, formatTime, nowLocal } from "./time";
import type { AppointmentRow } from "./types";

const QUEUE = 4;
const NEXT = 4;
const WEEK = 7;

export interface HoursWindow {
  id: number;
  day_of_week: number;
  start_time: string;
  end_time: string;
}

/** The headline numbers. What each one counts is described in docs/FUNCTIONAL_REQUIREMENTS.md. */
export function providerFigures(providerId: number, now = nowLocal()) {
  const appointments = one<{ today: number; left: number; upcoming: number; unclosed: number }>(
    `SELECT COALESCE(SUM(status <> 'cancelled' AND substr(start_at, 1, 10) = ?), 0) AS today,
            COALESCE(SUM(status = 'booked' AND start_at > ? AND substr(start_at, 1, 10) = ?), 0) AS left,
            COALESCE(SUM(status = 'booked' AND end_at >= ?), 0) AS upcoming,
            COALESCE(SUM(${awaitingOutcome()}), 0) AS unclosed
     FROM appointments WHERE provider_id = ?`,
    now.slice(0, 10),
    now,
    now.slice(0, 10),
    now,
    now,
    providerId,
  )!;
  const services = one<{ offered: number; hidden: number }>(
    "SELECT COALESCE(SUM(is_active = 1), 0) AS offered, COALESCE(SUM(is_active = 0), 0) AS hidden FROM services WHERE provider_id = ?",
    providerId,
  )!;
  return { ...appointments, ...services };
}

/** Everything on one day, in time order. Cancelled appointments are included and marked as such. */
export const daySchedule = (providerId: number, date: string) =>
  all<AppointmentRow>(`${APPOINTMENT_SELECT} WHERE a.provider_id = ? AND substr(a.start_at, 1, 10) = ? ORDER BY a.start_at, a.id`, providerId, date);

/** Confirmed appointments after today, soonest first. */
export const nextAppointments = (providerId: number, now = nowLocal()) =>
  all<AppointmentRow>(
    `${APPOINTMENT_SELECT} WHERE a.provider_id = ? AND a.status = 'booked' AND substr(a.start_at, 1, 10) > ? ORDER BY a.start_at LIMIT ?`,
    providerId,
    now.slice(0, 10),
    NEXT,
  );

/** The longest-waiting appointments without a recorded outcome. */
export const outcomeQueue = (providerId: number, now = nowLocal()) =>
  all<AppointmentRow>(`${APPOINTMENT_SELECT} WHERE a.provider_id = ? AND ${awaitingOutcome("a.")} ORDER BY a.start_at LIMIT ?`, providerId, now, QUEUE);

export type Phase = "closed" | "waiting" | "now" | "next" | "later";

/** Where each of a day's appointments stands at this moment. Only one can be "next". */
export function phases(rows: Pick<AppointmentRow, "status" | "start_at" | "end_at">[], now = nowLocal()): Phase[] {
  const next = rows.findIndex((a) => a.status === "booked" && a.start_at > now);
  return rows.map((a, i) => {
    if (a.status !== "booked") return "closed";
    if (a.end_at < now) return "waiting";
    if (a.start_at <= now) return "now";
    return i === next ? "next" : "later";
  });
}

export const weeklyHours = (providerId: number) =>
  all<HoursWindow>("SELECT id, day_of_week, start_time, end_time FROM availability WHERE provider_id = ? ORDER BY (day_of_week + 6) % 7, start_time", providerId);

export interface DayPlan {
  date: string;
  booked: number;
  hours: HoursWindow[];
  /** Set when the day is blocked; "reason" may be empty. */
  off: { reason: string | null } | null;
}

/** Working hours, blocks and confirmed bookings for a run of days. */
export function dayPlans(providerId: number, from: string, days = WEEK): DayPlan[] {
  const to = addDays(from, days - 1);
  const hours = weeklyHours(providerId);
  const off = all<{ off_date: string; reason: string | null }>("SELECT off_date, reason FROM time_off WHERE provider_id = ? AND off_date BETWEEN ? AND ?", providerId, from, to);
  const booked = all<{ date: string; n: number }>(
    "SELECT substr(start_at, 1, 10) AS date, COUNT(*) AS n FROM appointments WHERE provider_id = ? AND status = 'booked' AND substr(start_at, 1, 10) BETWEEN ? AND ? GROUP BY 1",
    providerId,
    from,
    to,
  );
  return Array.from({ length: days }, (_, i) => {
    const date = addDays(from, i);
    const block = off.find((o) => o.off_date === date);
    return {
      date,
      booked: booked.find((b) => b.date === date)?.n ?? 0,
      hours: hours.filter((h) => h.day_of_week === dayOfWeek(date)),
      off: block ? { reason: block.reason } : null,
    };
  });
}

/** "9:00 am to 1:00 pm, 2:00 pm to 5:00 pm" */
export const hoursText = (hours: Pick<HoursWindow, "start_time" | "end_time">[]) => hours.map((h) => `${formatTime(h.start_time)} to ${formatTime(h.end_time)}`).join(", ");

/** The working week in a few lines: neighbouring days with the same hours share one. */
export function hoursSummary(hours: HoursWindow[]): { days: string; hours: string }[] {
  const lines: { first: number; last: number; hours: string }[] = [];
  for (const day of [1, 2, 3, 4, 5, 6, 0]) {
    const text = hoursText(hours.filter((h) => h.day_of_week === day));
    const line = lines.at(-1);
    if (line?.hours === text) line.last = day;
    else lines.push({ first: day, last: day, hours: text });
  }
  return lines
    .filter((l) => l.hours)
    .map((l) => ({ days: l.first === l.last ? DAY_NAMES[l.first] : `${DAY_NAMES[l.first]} ${(l.first + 1) % 7 === l.last ? "and" : "to"} ${DAY_NAMES[l.last]}`, hours: l.hours }));
}

export interface DayOff {
  id: number;
  off_date: string;
  reason: string | null;
  /** Confirmed appointments still on the blocked day. Blocking never cancels them. */
  booked: AppointmentRow[];
}

export function daysOff(providerId: number, now = nowLocal()): DayOff[] {
  const today = now.slice(0, 10);
  const days = all<Omit<DayOff, "booked">>("SELECT id, off_date, reason FROM time_off WHERE provider_id = ? AND off_date >= ? ORDER BY off_date", providerId, today);
  const booked = all<AppointmentRow>(
    `${APPOINTMENT_SELECT} JOIN time_off t ON t.provider_id = a.provider_id AND t.off_date = substr(a.start_at, 1, 10)
     WHERE a.provider_id = ? AND a.status = 'booked' AND a.end_at >= ? ORDER BY a.start_at`,
    providerId,
    now,
  );
  return days.map((d) => ({ ...d, booked: booked.filter((a) => a.start_at.startsWith(d.off_date)) }));
}
