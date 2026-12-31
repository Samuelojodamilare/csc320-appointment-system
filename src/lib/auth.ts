import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { one, run } from "./db";
import { withReturnPath } from "./return-path";
import { removeExpiredSessions } from "./sessions";
import type { Role, User } from "./types";

const COOKIE = "oasms_session";
const SESSION_DAYS = 7;

export async function getCurrentUser(): Promise<User | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const user = one<User>(
    `SELECT u.id, u.full_name, u.email, u.phone, u.role, u.is_active, u.created_at
     FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token = ? AND s.expires_at > ? AND u.is_active = 1`,
    token,
    new Date().toISOString(),
  );
  return user ?? null;
}

/** Returns the signed-in user, or sends them to the login page and back to returnPath afterwards. */
export async function requireUser(roles?: Role[], returnPath: string | null = null): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect(withReturnPath("/login", returnPath));
  if (roles && !roles.includes(user.role)) redirect("/dashboard");
  return user;
}

export async function startSession(userId: number) {
  removeExpiredSessions();
  const token = randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  run("INSERT INTO sessions(token, user_id, expires_at) VALUES (?, ?, ?)", token, userId, expires.toISOString());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.COOKIE_SECURE === "true",
    expires,
  });
}

export async function endSession() {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (token) run("DELETE FROM sessions WHERE token = ?", token);
  store.delete(COOKIE);
}
