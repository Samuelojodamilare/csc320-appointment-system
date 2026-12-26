import { all, run } from "./db";

export const DEFAULT_SETTINGS: Record<string, string> = {
  organisation_name: "Campus Services Centre",
  cancellation_cutoff_hours: "2",
  reminder_hours: "24,1",
  slot_interval_minutes: "30",
  min_notice_minutes: "60",
  booking_horizon_days: "30",
};

export const SETTING_LABELS: Record<string, string> = {
  organisation_name: "Organisation name",
  cancellation_cutoff_hours: "Clients can cancel or reschedule up to this many hours before the start",
  reminder_hours: "Send reminders this many hours before (comma separated)",
  slot_interval_minutes: "Gap between possible start times (minutes)",
  min_notice_minutes: "Minimum notice for a new booking (minutes)",
  booking_horizon_days: "How many days ahead clients can book",
};

export function getSettings(): Record<string, string> {
  const rows = all<{ key: string; value: string }>("SELECT key, value FROM settings");
  const out = { ...DEFAULT_SETTINGS };
  for (const r of rows) out[r.key] = r.value;
  return out;
}

export function getNumberSetting(key: string): number {
  const v = Number(getSettings()[key]);
  return Number.isFinite(v) ? v : Number(DEFAULT_SETTINGS[key]);
}

export function getReminderHours(): number[] {
  return getSettings()
    .reminder_hours.split(",")
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isFinite(n) && n > 0)
    .sort((a, b) => a - b);
}

export function saveSetting(key: string, value: string) {
  run("INSERT INTO settings(key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", key, value);
}
