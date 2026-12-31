import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";

// One-time messages after a form is submitted. The text travels in an HTTP-only
// cookie and the address holds only a random id that must match it, so a crafted
// link can never make the app display a message of its own.

const COOKIE = "oasms_notice";
const MAX_AGE_SECONDS = 60;

export interface Notice {
  kind: "error" | "success";
  message: string;
}

/** Stores a message and returns the id to put in the address. */
export async function saveNotice(notice: Notice): Promise<string> {
  const id = randomBytes(8).toString("hex");
  (await cookies()).set(COOKIE, JSON.stringify({ id, ...notice }), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.COOKIE_SECURE === "true",
    maxAge: MAX_AGE_SECONDS,
  });
  return id;
}

/** Returns the message for this id, if this browser is the one it was meant for. */
export async function readNotice(id: string): Promise<Notice | null> {
  if (!id) return null;
  try {
    const saved = JSON.parse((await cookies()).get(COOKIE)?.value ?? "");
    if (saved.id !== id || typeof saved.message !== "string") return null;
    return { kind: saved.kind === "success" ? "success" : "error", message: saved.message };
  } catch {
    return null;
  }
}
