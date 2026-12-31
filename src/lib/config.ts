import { createHash, timingSafeEqual } from "node:crypto";

/** Demo accounts and their credentials exist only when DEMO_MODE is exactly "true". */
export const isDemoMode = () => process.env.DEMO_MODE === "true";

export const MIN_SECRET_LENGTH = 16;

/** The reminder secret, or null when it is missing, the old placeholder, or too short. */
export function getCronSecret(): string | null {
  const secret = process.env.CRON_SECRET?.trim() ?? "";
  return secret.length >= MIN_SECRET_LENGTH ? secret : null;
}

/** Compares two secrets without revealing through timing how much of them matches. */
export function sameSecret(a: string, b: string): boolean {
  const hash = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(hash(a), hash(b));
}
