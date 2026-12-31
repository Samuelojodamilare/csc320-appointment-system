import { all, run } from "./db";
import { AppError } from "./types";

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

/** Safe whole-number ranges for the numeric settings. */
export const NUMBER_LIMITS: Record<string, { min: number; max: number; name: string }> = {
  cancellation_cutoff_hours: { min: 0, max: 720, name: "The cancellation cutoff" },
  slot_interval_minutes: { min: 5, max: 240, name: "The gap between start times" },
  min_notice_minutes: { min: 0, max: 10080, name: "The minimum notice" },
  booking_horizon_days: { min: 1, max: 365, name: "The booking horizon" },
};
const REMINDER_LIMITS = { min: 1, max: 168 };

const isWholeNumber = (value: string, min: number, max: number) => /^\d{1,6}$/.test(value) && Number(value) >= min && Number(value) <= max;

/** Checks every submitted setting and returns clean values, or throws without saving anything. */
export function validateSettings(input: Record<string, string>): Record<string, string> {
  const organisation = (input.organisation_name ?? "").trim();
  if (!organisation || organisation.length > 80) throw new AppError("The organisation name must be between 1 and 80 characters.");
  const clean: Record<string, string> = { organisation_name: organisation };

  for (const [key, { min, max, name }] of Object.entries(NUMBER_LIMITS)) {
    const value = (input[key] ?? "").trim();
    if (!isWholeNumber(value, min, max)) throw new AppError(`${name} must be a whole number from ${min} to ${max}.`);
    clean[key] = String(Number(value));
  }

  const hours = (input.reminder_hours ?? "").split(",").map((h) => h.trim());
  if (!hours.every((h) => isWholeNumber(h, REMINDER_LIMITS.min, REMINDER_LIMITS.max))) {
    throw new AppError(`Reminder hours should look like 24,1 using whole numbers from ${REMINDER_LIMITS.min} to ${REMINDER_LIMITS.max}.`);
  }
  clean.reminder_hours = [...new Set(hours.map(Number))].join(",");
  return clean;
}

export function getSettings(): Record<string, string> {
  const rows = all<{ key: string; value: string }>("SELECT key, value FROM settings");
  const out = { ...DEFAULT_SETTINGS };
  for (const r of rows) out[r.key] = r.value;
  return out;
}

/** Reads a numeric setting. An unsafe stored value falls back to the default. */
export function getNumberSetting(key: string): number {
  const { min, max } = NUMBER_LIMITS[key];
  const value = getSettings()[key].trim();
  return Number(isWholeNumber(value, min, max) ? value : DEFAULT_SETTINGS[key]);
}

export function getReminderHours(): number[] {
  return getSettings()
    .reminder_hours.split(",")
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isInteger(n) && n >= REMINDER_LIMITS.min && n <= REMINDER_LIMITS.max)
    .sort((a, b) => a - b);
}

export function saveSetting(key: string, value: string) {
  run("INSERT INTO settings(key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", key, value);
}
