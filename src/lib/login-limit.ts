// Slows down password guessing: after MAX_FAILURES failed logins for one email
// address within WINDOW_MS, that address is paused for LOCK_MS.
//
// Kept in memory, so the counts reset when the app restarts and are not shared
// between several running copies of the app.

export const MAX_FAILURES = 5;
export const WINDOW_MS = 15 * 60_000;
export const LOCK_MS = 15 * 60_000;
export const MAX_TRACKED = 10_000;

interface Entry {
  failures: number;
  expiresAt: number; // end of the counting window, or of the pause once locked
}

declare global {
  // eslint-disable-next-line no-var
  var __oasmsLoginFailures: Map<string, Entry> | undefined;
}
const store = () => (globalThis.__oasmsLoginFailures ??= new Map());
const keyFor = (email: string) => email.trim().toLowerCase().slice(0, 254);

function current(key: string, now: number): Entry | undefined {
  const entry = store().get(key);
  if (entry && entry.expiresAt <= now) {
    store().delete(key);
    return undefined;
  }
  return entry;
}

/** Whole minutes until this address may try again, or 0 when it is not paused. */
export function loginPausedMinutes(email: string, now = Date.now()): number {
  const entry = current(keyFor(email), now);
  return entry && entry.failures >= MAX_FAILURES ? Math.ceil((entry.expiresAt - now) / 60_000) : 0;
}

/** Counts a failed login. Unknown addresses are counted too, so nothing reveals which exist. */
export function recordLoginFailure(email: string, now = Date.now()) {
  const key = keyFor(email);
  const entry = current(key, now) ?? { failures: 0, expiresAt: now + WINDOW_MS };
  if (entry.failures >= MAX_FAILURES) return; // already paused; more attempts do not extend it
  entry.failures++;
  if (entry.failures === MAX_FAILURES) entry.expiresAt = now + LOCK_MS;
  store().set(key, entry);
  if (store().size > MAX_TRACKED) makeRoom(now);
}

/** Forgets past failures after a successful login. */
export const clearLoginFailures = (email: string) => void store().delete(keyFor(email));

/** Keeps memory use bounded: drops finished entries, then the oldest unpaused one. */
function makeRoom(now: number) {
  for (const [key, entry] of store()) if (entry.expiresAt <= now) store().delete(key);
  if (store().size <= MAX_TRACKED) return;
  for (const [key, entry] of store()) {
    if (entry.failures < MAX_FAILURES) return void store().delete(key);
  }
  store().delete(store().keys().next().value!);
}
