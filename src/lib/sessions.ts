import { run } from "./db";

/** Deletes sessions whose expiry time has passed. Called at every login. */
export function removeExpiredSessions(now = new Date()): number {
  return Number(run("DELETE FROM sessions WHERE expires_at <= ?", now.toISOString()).changes);
}
