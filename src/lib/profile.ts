import { one, run } from "./db";
import { clearLoginFailures, loginPausedMinutes, recordLoginFailure } from "./login-limit";
import { hashPassword, verifyPassword } from "./password";
import { AppError, type User } from "./types";
import { validateName, validatePassword } from "./validation";

/** People change only their own name here. Email and role are never read from the form. */
export function changeName(user: User, name: string) {
  run("UPDATE users SET full_name = ? WHERE id = ?", validateName(name), user.id);
}

export interface PasswordChange {
  current: string;
  password: string;
  confirm: string;
}

/** Replaces the user's own password. The caller must start a new session: every old one is ended here. */
export function changePassword(user: User, { current, password, confirm }: PasswordChange) {
  const key = `password-change:${user.id}`; // counted apart from logins, so it cannot lock anyone out
  const minutes = loginPausedMinutes(key);
  if (minutes > 0) throw new AppError(`Too many wrong passwords. Please try again in ${minutes} minute${minutes === 1 ? "" : "s"}.`);
  const saved = one<{ password_hash: string }>("SELECT password_hash FROM users WHERE id = ?", user.id)!.password_hash;
  if (!verifyPassword(current, saved)) {
    recordLoginFailure(key);
    throw new AppError("Your current password is not correct.");
  }
  clearLoginFailures(key);
  const next = validatePassword(password);
  if (next !== confirm) throw new AppError("The two new passwords do not match.");
  if (next === current) throw new AppError("Please choose a password that is different from the current one.");
  run("UPDATE users SET password_hash = ? WHERE id = ?", hashPassword(next), user.id);
  run("DELETE FROM sessions WHERE user_id = ?", user.id);
}
