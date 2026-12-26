import { all, one } from "./db";
import { getNumberSetting } from "./settings";
import { addDays, addMinutes, dayOfWeek, nowLocal, todayLocal } from "./time";

export interface SlotResult {
  slots: string[]; // start times "HH:MM"
  reason: string | null; // why there are no slots, if none
}

interface Window {
  start_time: string;
  end_time: string;
}

/**
 * Works out the free start times for a provider on a date.
 * A start time is free when the whole appointment fits inside the provider's
 * working hours, the day is not marked as time off, it does not overlap the
 * provider's other booked appointments, it does not overlap the client's own
 * booked appointments, and it respects the minimum notice and booking horizon.
 */
export function getAvailableSlots(opts: {
  providerId: number;
  durationMinutes: number;
  date: string;
  clientId?: number;
  excludeAppointmentId?: number;
}): SlotResult {
  const { providerId, durationMinutes, date, clientId, excludeAppointmentId = 0 } = opts;
  const today = todayLocal();
  const horizon = getNumberSetting("booking_horizon_days");
  if (date < today) return { slots: [], reason: "That date has passed." };
  if (date > addDays(today, horizon)) return { slots: [], reason: `Bookings open only ${horizon} days ahead.` };

  const off = one<{ reason: string | null }>("SELECT reason FROM time_off WHERE provider_id = ? AND off_date = ?", providerId, date);
  if (off) return { slots: [], reason: `The provider is not available on this day${off.reason ? ` (${off.reason})` : ""}.` };

  const windows = all<Window>(
    "SELECT start_time, end_time FROM availability WHERE provider_id = ? AND day_of_week = ? ORDER BY start_time",
    providerId,
    dayOfWeek(date),
  );
  if (windows.length === 0) return { slots: [], reason: "The provider does not work on this day of the week." };

  const busy = all<{ start_at: string; end_at: string }>(
    `SELECT start_at, end_at FROM appointments
     WHERE status = 'booked' AND id <> ? AND substr(start_at, 1, 10) = ?
       AND (provider_id = ? OR client_id = ?)`,
    excludeAppointmentId,
    date,
    providerId,
    clientId ?? -1,
  );

  const step = getNumberSetting("slot_interval_minutes");
  const earliest = addMinutes(nowLocal(), getNumberSetting("min_notice_minutes"));
  const slots: string[] = [];

  for (const w of windows) {
    let start = `${date}T${w.start_time}`;
    const windowEnd = `${date}T${w.end_time}`;
    while (addMinutes(start, durationMinutes) <= windowEnd) {
      const end = addMinutes(start, durationMinutes);
      const clash = busy.some((b) => start < b.end_at && b.start_at < end);
      if (!clash && start >= earliest) slots.push(start.slice(11));
      start = addMinutes(start, step);
    }
  }
  return { slots, reason: slots.length ? null : "Every time on this day is already taken or too soon. Try another date." };
}
