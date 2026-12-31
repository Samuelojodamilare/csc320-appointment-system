import { APPOINTMENT_SELECT, awaitingOutcome } from "./appointments";
import { all, one } from "./db";
import { nowLocal } from "./time";
import type { AppointmentRow } from "./types";

const RECENT = 6;

/** Fixed order, so a status keeps its place and colour in every chart. */
export const STATUSES = ["booked", "completed", "cancelled", "no_show"] as const;
export type StatusCounts = Record<(typeof STATUSES)[number], number>;

const COUNT_BY_STATUS = STATUSES.map((s) => `COALESCE(SUM(a.status = '${s}'), 0) AS ${s}`).join(", ");

/** The headline numbers. What each one counts is described in docs/FUNCTIONAL_REQUIREMENTS.md. */
export function adminFigures(now = nowLocal()) {
  const people = one<{ clients: number; clientsOff: number; providers: number; providersOff: number }>(
    `SELECT COALESCE(SUM(role = 'client'), 0) AS clients, COALESCE(SUM(role = 'client' AND is_active = 0), 0) AS clientsOff,
            COALESCE(SUM(role = 'provider'), 0) AS providers, COALESCE(SUM(role = 'provider' AND is_active = 0), 0) AS providersOff
     FROM users`,
  )!;
  const appointments = one<{ total: number; today: number; upcoming: number; unclosed: number }>(
    `SELECT COUNT(*) AS total,
            COALESCE(SUM(status <> 'cancelled' AND substr(start_at, 1, 10) = ?), 0) AS today,
            COALESCE(SUM(status = 'booked' AND end_at >= ?), 0) AS upcoming,
            COALESCE(SUM(${awaitingOutcome()}), 0) AS unclosed
     FROM appointments`,
    now.slice(0, 10),
    now,
    now,
  )!;
  return { ...people, ...appointments };
}

/** Every appointment ever made, by its present status. */
export const statusCounts = (): StatusCounts => one<StatusCounts>(`SELECT ${COUNT_BY_STATUS} FROM appointments a`)!;

export interface ProviderLoad extends StatusCounts {
  id: number;
  name: string;
  specialty: string | null;
  is_active: number;
  total: number;
}

/** Every provider with the appointments assigned to them, busiest first. */
export const providerLoads = () =>
  all<ProviderLoad>(
    `SELECT u.id, u.full_name AS name, u.is_active, pp.specialty, COUNT(a.id) AS total, ${COUNT_BY_STATUS}
     FROM users u LEFT JOIN provider_profiles pp ON pp.user_id = u.id LEFT JOIN appointments a ON a.provider_id = u.id
     WHERE u.role = 'provider' GROUP BY u.id ORDER BY total DESC, u.full_name`,
  );

export const recentBookings = () => all<AppointmentRow>(`${APPOINTMENT_SELECT} ORDER BY a.created_at DESC, a.id DESC LIMIT ?`, RECENT);
