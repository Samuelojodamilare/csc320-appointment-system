import { APPOINTMENT_SELECT, countUpcoming } from "./appointments";
import { all, one } from "./db";
import { nowLocal } from "./time";
import type { AppointmentRow } from "./types";

/** Rows listed under the next appointment. */
const LATER = 4;
const NOTES = 6;

export interface Note {
  id: number;
  title: string;
  message: string;
  link: string | null;
  is_read: number;
  created_at: string;
}

/** Everything about a client's own appointments that the dashboard shows. */
export function clientOverview(clientId: number, now = nowLocal()) {
  const [next, ...later] = all<AppointmentRow>(
    `${APPOINTMENT_SELECT} WHERE a.client_id = ? AND a.status = 'booked' AND a.end_at >= ? ORDER BY a.start_at LIMIT ?`,
    clientId,
    now,
    LATER + 1,
  );
  const closed = one<{ completed: number | null; cancelled: number | null }>(
    "SELECT SUM(status = 'completed') AS completed, SUM(status = 'cancelled') AS cancelled FROM appointments WHERE client_id = ?",
    clientId,
  );
  return { next: next as AppointmentRow | undefined, later, upcoming: countUpcoming(clientId, now), completed: closed?.completed ?? 0, cancelled: closed?.cancelled ?? 0 };
}

export const latestNotes = (userId: number) => all<Note>("SELECT id, title, message, link, is_read, created_at FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT ?", userId, NOTES);
