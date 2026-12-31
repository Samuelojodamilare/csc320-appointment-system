import { all } from "./db";
import { getNumberSetting } from "./settings";
import { getAvailableSlots } from "./slots";
import { addDays, dayOfWeek, minutesBetween, todayLocal } from "./time";

export interface BookableService {
  id: number;
  name: string;
  description: string | null;
  duration_minutes: number;
  provider_id: number;
  provider_name: string;
  specialty: string | null;
  location: string | null;
}

export interface OpenDay {
  date: string;
  slots: string[];
}

/** Active services whose provider is also active. */
export const listBookableServices = () =>
  all<BookableService>(
    `SELECT s.id, s.name, s.description, s.duration_minutes, s.provider_id,
            u.full_name AS provider_name, pp.specialty, pp.location
     FROM services s JOIN users u ON u.id = s.provider_id
     LEFT JOIN provider_profiles pp ON pp.user_id = s.provider_id
     WHERE s.is_active = 1 AND u.is_active = 1 ORDER BY s.name, s.id`,
  );

/** How far ahead the public page looks for free times. Always inside the calendar below. */
export const SEARCH_DAYS = 28;

/** Days on one page of the calendar: five whole weeks. */
const PAGE_DAYS = 35;

/** Five whole weeks from a Monday. Page 0 starts this week: at least today and the next SEARCH_DAYS days. */
export function calendarWeeks(page = 0): string[] {
  const today = todayLocal();
  const monday = addDays(today, -((dayOfWeek(today) + 6) % 7));
  return Array.from({ length: PAGE_DAYS }, (_, i) => addDays(monday, page * PAGE_DAYS + i));
}

/** The calendar page a date is on; earlier dates count as page 0. */
export const calendarPage = (date: string) => Math.max(0, Math.floor(minutesBetween(`${calendarWeeks()[0]}T00:00`, `${date}T00:00`) / 1440 / PAGE_DAYS));

/** How many times are free on each of these days. Days without any are left out. */
export function openCounts(service: Pick<BookableService, "provider_id" | "duration_minutes">, days: string[], clientId?: number): Map<string, number> {
  const counts = new Map<string, number>();
  for (const date of days) {
    const free = getAvailableSlots({ providerId: service.provider_id, durationMinutes: service.duration_minutes, date, clientId }).slots.length;
    if (free > 0) counts.set(date, free);
  }
  return counts;
}

/** The next days with at least one free time, soonest first. */
export function nextOpenDays(service: Pick<BookableService, "provider_id" | "duration_minutes">, count = Infinity, clientId?: number): OpenDay[] {
  const today = todayLocal();
  const last = Math.min(getNumberSetting("booking_horizon_days"), SEARCH_DAYS);
  const days: OpenDay[] = [];
  for (let i = 0; i <= last && days.length < count; i++) {
    const date = addDays(today, i);
    const { slots } = getAvailableSlots({ providerId: service.provider_id, durationMinutes: service.duration_minutes, date, clientId });
    if (slots.length > 0) days.push({ date, slots });
  }
  return days;
}
