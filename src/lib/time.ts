// All appointment times are stored as local wall-clock strings in the
// organisation's time zone: "YYYY-MM-DDTHH:MM". Strings in this format sort
// correctly, which keeps clash checks simple (a.start < b.end && b.start < a.end).

export const APP_TZ = process.env.APP_TIMEZONE || "Africa/Lagos";

export function nowLocal(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: APP_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}

export const todayLocal = () => nowLocal().slice(0, 10);

function toMs(local: string): number {
  const [d, t = "00:00"] = local.split("T");
  const [y, m, day] = d.split("-").map(Number);
  const [h, min] = t.split(":").map(Number);
  return Date.UTC(y, m - 1, day, h, min);
}

function fromMs(ms: number): string {
  return new Date(ms).toISOString().slice(0, 16);
}

export const addMinutes = (local: string, mins: number) => fromMs(toMs(local) + mins * 60_000);
export const addDays = (date: string, n: number) => fromMs(toMs(date) + n * 86_400_000).slice(0, 10);
export const dayOfWeek = (date: string) => new Date(toMs(date)).getUTCDay();
export const minutesBetween = (a: string, b: string) => (toMs(b) - toMs(a)) / 60_000;

export const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const fmt = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...opts });

export const formatDate = (local: string) =>
  fmt({ weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(new Date(toMs(local)));

/** "Thu, 7 Jan": for dates close enough not to need the year. */
export const formatDayMonth = (local: string) => formatDate(local).replace(/ \d{4}$/, "");

/** "28 Dec to 31 Jan 2027": the first and last of a run of dates. */
export function formatPeriod(dates: string[]): string {
  const [first, last] = [dateParts(dates[0]), dateParts(dates[dates.length - 1])];
  return `${first.day} ${first.month} to ${last.day} ${last.month} ${dates[dates.length - 1].slice(0, 4)}`;
}

export const formatTime = (local: string) =>
  fmt({ hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(toMs(local.includes("T") ? local : `2000-01-01T${local}`)));

/** How far away an appointment is, in words: "Tomorrow", "In 5 days". */
export function howSoon(start: string, now = nowLocal()): string {
  if (start <= now) return "Happening now";
  const days = Math.round(minutesBetween(now.slice(0, 10), start.slice(0, 10)) / 1440);
  return days === 0 ? "Today" : days === 1 ? "Tomorrow" : `In ${days} days`;
}

/** "9 am", "1:30 pm": for tight spaces. */
export const shortTime = (local: string) => formatTime(local).replace(":00", "");

/** "20 minutes", "1 hour 5 minutes". */
export function duration(minutes: number): string {
  const [h, m] = [Math.floor(minutes / 60), minutes % 60];
  return [h > 0 && hours(h), (m > 0 || h === 0) && `${m} minute${m === 1 ? "" : "s"}`].filter(Boolean).join(" ");
}

/** The parts of a date shown on a calendar tile. */
export function dateParts(date: string) {
  const d = new Date(toMs(date));
  return { weekday: fmt({ weekday: "short" }).format(d), day: fmt({ day: "numeric" }).format(d), month: fmt({ month: "short" }).format(d) };
}

export const formatDateTime = (local: string) => `${formatDate(local)}, ${formatTime(local)}`;

/** Converts a UTC timestamp from SQLite's datetime('now') to a local display string. */
export function formatStamp(utc: string): string {
  const d = new Date(utc.replace(" ", "T") + "Z");
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: APP_TZ,
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(d);
}

/** True only for real calendar dates: "2026-02-30" and "2026-04-00" are refused. */
export function isValidDate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const ms = toMs(s);
  return !Number.isNaN(ms) && fromMs(ms).slice(0, 10) === s;
}
export const isValidTime = (s: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s);

/** "1 hour", "2 hours". */
export const hours = (n: number) => `${n} hour${n === 1 ? "" : "s"}`;
