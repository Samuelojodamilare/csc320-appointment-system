import { all } from "./db";
import { getNumberSetting } from "./settings";
import { getAvailableSlots } from "./slots";
import { addDays, dayOfWeek, todayLocal } from "./time";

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

/** Five whole weeks from this week's Monday: at least today and the next SEARCH_DAYS days. */
export function calendarWeeks(): string[] {
  const today = todayLocal();
  const monday = addDays(today, -((dayOfWeek(today) + 6) % 7));
  return Array.from({ length: 35 }, (_, i) => addDays(monday, i));
}

/** The next days with at least one free time, soonest first. */
export function nextOpenDays(service: Pick<BookableService, "provider_id" | "duration_minutes">, count = Infinity): OpenDay[] {
  const today = todayLocal();
  const last = Math.min(getNumberSetting("booking_horizon_days"), SEARCH_DAYS);
  const days: OpenDay[] = [];
  for (let i = 0; i <= last && days.length < count; i++) {
    const date = addDays(today, i);
    const { slots } = getAvailableSlots({ providerId: service.provider_id, durationMinutes: service.duration_minutes, date });
    if (slots.length > 0) days.push({ date, slots });
  }
  return days;
}
