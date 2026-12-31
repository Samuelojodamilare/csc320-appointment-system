// Where to go after logging in. Only the booking pages of this app are accepted,
// so a crafted link can never send someone to another site after login.

const BOOKING_PATH = /^\/book(\?service=\d{1,9}(&date=\d{4}-\d{2}-\d{2}(&time=\d{2}:\d{2})?)?)?$/;

/** Returns the path when it is a booking page, otherwise null. */
export const safeReturnPath = (path: string): string | null => (BOOKING_PATH.test(path) ? path : null);

/** Adds the return path to a login or registration address. */
export function withReturnPath(page: "/login" | "/register", path: string | null): string {
  return path ? `${page}?next=${encodeURIComponent(path)}` : page;
}
