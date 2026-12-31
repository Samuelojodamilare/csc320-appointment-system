import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";

// One-time messages after a form is submitted. The text travels in an HTTP-only
// cookie and the address holds only a random id that must match it, so a crafted
// link can never make the app display a message of its own. After an error the
// cookie also carries what was typed, so the form can be filled in again.
// Passwords must never be passed in "values".

const COOKIE = "oasms_notice";
const MAX_AGE_SECONDS = 60;
/** Typed details last longer, so a booking note survives while another time is chosen. */
const VALUES_MAX_AGE_SECONDS = 600;

export interface Notice {
  /** "confirm" asks a question the page shows itself; its message is not displayed. */
  kind: "error" | "success" | "confirm";
  message: string;
  values?: Record<string, string>;
}

/** Browsers drop cookies over about 4 KB; the message matters more than the values. */
const MAX_COOKIE_LENGTH = 3500;

/** Stores a message and returns the id to put in the address. */
export async function saveNotice(notice: Notice): Promise<string> {
  const id = randomBytes(8).toString("hex");
  let text = JSON.stringify({ id, ...notice });
  if (encodeURIComponent(text).length > MAX_COOKIE_LENGTH) text = JSON.stringify({ id, kind: notice.kind, message: notice.message });
  (await cookies()).set(COOKIE, text, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.COOKIE_SECURE === "true",
    maxAge: notice.values ? VALUES_MAX_AGE_SECONDS : MAX_AGE_SECONDS,
  });
  return id;
}

/** Returns the message for this id, if this browser is the one it was meant for. */
export async function readNotice(id: string): Promise<Notice | null> {
  if (!id) return null;
  try {
    const saved = JSON.parse((await cookies()).get(COOKIE)?.value ?? "");
    if (saved.id !== id || typeof saved.message !== "string") return null;
    return { kind: saved.kind === "success" || saved.kind === "confirm" ? saved.kind : "error", message: saved.message, values: saved.values ?? {} };
  } catch {
    return null;
  }
}
