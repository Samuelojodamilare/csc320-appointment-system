// Where to go after logging in. Only the booking pages of this app are accepted,
// so a crafted link can never send someone to another site after login.

const BOOKING_PATH = /^\/book(\?service=\d{1,9}(&date=\d{4}-\d{2}-\d{2}(&time=\d{2}:\d{2})?)?)?$/;

/** Address of a booking step. "draft" is the id of a saved note; "page" only turns the calendar. */
export function bookingPath(step: { service?: string | number; date?: string; time?: string; draft?: string; page?: number }): string {
  const query = Object.entries(step)
    .filter(([, value]) => value !== undefined && value !== "")
    .map(([key, value]) => `${key}=${encodeURIComponent(String(value)).replaceAll("%3A", ":")}`);
  return query.length > 0 ? `/book?${query.join("&")}` : "/book";
}

/** Returns the path when it is a booking page, otherwise null. */
export const safeReturnPath = (path: string): string | null => (BOOKING_PATH.test(path) ? path : null);

/** Adds the return path to a login or registration address. */
export function withReturnPath(page: "/login" | "/register", path: string | null): string {
  return path ? `${page}?next=${encodeURIComponent(path)}` : page;
}
