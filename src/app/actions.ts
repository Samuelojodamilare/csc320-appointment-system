"use server";

import { redirect } from "next/navigation";
import { bookAppointment, cancelAppointment, markAppointment, rescheduleAppointment } from "@/lib/appointments";
import { blockDay, removeHours } from "@/lib/availability";
import { endSession, requireUser, startSession } from "@/lib/auth";
import { getDb, one, run, transaction } from "@/lib/db";
import { clearLoginFailures, loginPausedMinutes, recordLoginFailure } from "@/lib/login-limit";
import { saveNotice, type Notice } from "@/lib/notice";
import { hashPassword, verifyPassword } from "@/lib/password";
import { changeName, changePassword } from "@/lib/profile";
import { runReminders } from "@/lib/reminders";
import { bookingPath, safeReturnPath, withReturnPath } from "@/lib/return-path";
import { DEFAULT_SETTINGS, saveSetting, validateSettings } from "@/lib/settings";
import { isValidTime } from "@/lib/time";
import { AppError } from "@/lib/types";
import { LIMITS, limitText, validateAccount, validateService } from "@/lib/validation";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const num = (f: FormData, k: string) => Number(f.get(k));

/**
 * Redirects to a page that shows a one-time message. Always use as "return go(...)".
 * After an error, "values" fills the form in again; never include passwords.
 */
async function go(path: string, kind: Notice["kind"], message: string, values?: Record<string, string>): Promise<never> {
  const id = await saveNotice({ kind, message, values });
  redirect(`${path}${path.includes("?") ? "&" : "?"}notice=${id}`);
}

/** Runs a domain action and turns friendly errors into a message on the page. */
async function attempt<T>(fn: () => T, onErrorPath: string, values?: Record<string, string>): Promise<T> {
  try {
    return fn();
  } catch (e) {
    if (e instanceof AppError) return go(onErrorPath, "error", e.message, values);
    throw e;
  }
}

// ---------- Accounts ----------

export async function loginAction(form: FormData) {
  const email = str(form, "email").toLowerCase();
  const password = str(form, "password");
  const next = safeReturnPath(str(form, "next"));
  const fail = (message: string) => go(withReturnPath("/login", next), "error", message, { email });
  const minutes = loginPausedMinutes(email);
  if (minutes > 0) return fail(`Too many failed attempts for this email. Please try again in ${minutes} minute${minutes === 1 ? "" : "s"}.`);
  const user = one<{ id: number; password_hash: string; is_active: number }>(
    "SELECT id, password_hash, is_active FROM users WHERE email = ?",
    email,
  );
  if (!user || !verifyPassword(password, user.password_hash)) {
    recordLoginFailure(email);
    return fail("Wrong email or password.");
  }
  clearLoginFailures(email);
  if (!user.is_active) return fail("This account has been deactivated. Please contact the administrator.");
  await startSession(user.id);
  redirect(next ?? "/dashboard");
}

const accountFields = (form: FormData) => ({ fullName: str(form, "full_name"), email: str(form, "email"), phone: str(form, "phone"), password: str(form, "password") });

export async function registerAction(form: FormData) {
  const next = safeReturnPath(str(form, "next"));
  const back = withReturnPath("/register", next);
  const typed = { full_name: str(form, "full_name"), email: str(form, "email"), phone: str(form, "phone") };
  const { fullName, email, phone, password } = await attempt(() => validateAccount(accountFields(form)), back, typed);
  if (password !== str(form, "confirm")) return go(back, "error", "The two passwords do not match.", typed);
  if (one("SELECT 1 FROM users WHERE email = ?", email)) return go(back, "error", "An account with this email already exists.", typed);
  const result = run(
    "INSERT INTO users(full_name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, 'client')",
    fullName,
    email,
    phone || null,
    hashPassword(password),
  );
  run(
    "INSERT INTO notifications(user_id, title, message, link) VALUES (?, 'Welcome', 'Your account is ready. You can now book an appointment.', '/book')",
    Number(result.lastInsertRowid),
  );
  await startSession(Number(result.lastInsertRowid));
  redirect(next ?? "/dashboard");
}

export async function logoutAction() {
  await endSession();
  redirect("/login");
}

export async function changeNameAction(form: FormData) {
  const user = await requireUser();
  const name = str(form, "full_name");
  await attempt(() => changeName(user, name), "/profile", { full_name: name });
  return go("/profile", "success", "Your name has been updated.");
}

export async function changePasswordAction(form: FormData) {
  const user = await requireUser();
  await attempt(() => changePassword(user, { current: str(form, "current"), password: str(form, "password"), confirm: str(form, "confirm") }), "/profile");
  await startSession(user.id);
  return go("/profile", "success", "Your password has been changed. Other devices have been logged out.");
}

// ---------- Appointments ----------

const bookingFields = (form: FormData) => ({ service: num(form, "service_id"), date: str(form, "date"), time: str(form, "time") });

export async function bookAction(form: FormData) {
  const chosen = bookingFields(form);
  const user = await requireUser(["client"], safeReturnPath(bookingPath(chosen)) ?? "/book");
  const notes = str(form, "notes");
  // The review step sends the client back to the free times if this one has gone.
  const id = await attempt(() => bookAppointment(user, chosen.service, chosen.date, chosen.time, notes), bookingPath(chosen), { notes });
  return go(`/appointments/${id}`, "success", "Your appointment is booked. A confirmation has been sent.", { booked: "yes" });
}

/** Goes back a step from the review and keeps the note. */
export async function reviseBookingAction(step: "service" | "time", form: FormData) {
  const { service, date } = bookingFields(form);
  await requireUser(["client"]);
  const notes = str(form, "notes").slice(0, LIMITS.note);
  const draft = notes ? await saveNotice({ kind: "success", message: "", values: { notes } }) : undefined;
  redirect(bookingPath(step === "service" ? { draft } : { service, date, draft }));
}

export async function cancelAction(form: FormData) {
  const user = await requireUser();
  const id = num(form, "appointment_id");
  await attempt(() => cancelAppointment(user, id, str(form, "reason")), `/appointments/${id}`);
  return go(`/appointments/${id}`, "success", "The appointment has been cancelled.");
}

export async function rescheduleAction(form: FormData) {
  const user = await requireUser();
  const id = num(form, "appointment_id");
  const date = str(form, "date");
  await attempt(() => rescheduleAppointment(user, id, date, str(form, "time")), `/appointments/${id}/reschedule?date=${date}`);
  return go(`/appointments/${id}`, "success", "The appointment has been moved to the new time.");
}

export async function markAction(form: FormData) {
  const user = await requireUser(["provider", "admin"]);
  const id = num(form, "appointment_id");
  const outcome = str(form, "outcome") === "no_show" ? "no_show" : "completed";
  const back = str(form, "from") === "dashboard" ? "/dashboard" : `/appointments/${id}`;
  await attempt(() => markAppointment(user, id, outcome), back);
  return go(back, "success", outcome === "completed" ? "Marked as completed." : "Marked as no-show.");
}

// ---------- Provider: availability, time off, services ----------

const HOURS = "/provider/availability";
const SERVICES = "/provider/services";

export async function addAvailabilityAction(form: FormData) {
  const user = await requireUser(["provider"]);
  const day = num(form, "day_of_week");
  const start = str(form, "start_time");
  const end = str(form, "end_time");
  const refuse = (message: string) => go(HOURS, "error", message, { day_of_week: str(form, "day_of_week"), start_time: start, end_time: end });
  if (!str(form, "day_of_week") || !(Number.isInteger(day) && day >= 0 && day <= 6) || !isValidTime(start) || !isValidTime(end)) return refuse("Please choose a day, start time and end time.");
  if (start >= end) return refuse("The end time must be after the start time.");
  const overlap = one(
    "SELECT 1 FROM availability WHERE provider_id = ? AND day_of_week = ? AND start_time < ? AND ? < end_time",
    user.id,
    day,
    end,
    start,
  );
  if (overlap) return refuse("These hours overlap hours you already have on that day.");
  run("INSERT INTO availability(provider_id, day_of_week, start_time, end_time) VALUES (?, ?, ?, ?)", user.id, day, start, end);
  return go(HOURS, "success", "Working hours added.");
}

/** The affected appointments the provider was shown before confirming. */
const seen = (form: FormData) => str(form, "seen").split(",").filter(Boolean).map(Number);

const stillBooked = (n: number) => `${n} confirmed appointment${n === 1 ? " is still booked and has" : "s are still booked and have"} not been cancelled.`;

export async function deleteAvailabilityAction(form: FormData) {
  const user = await requireUser(["provider"]);
  const { done, affected } = await attempt(() => removeHours(user.id, num(form, "id"), seen(form)), HOURS);
  if (!done) return go(HOURS, "confirm", "", { confirm: "hours", id: str(form, "id") });
  return go(HOURS, "success", affected > 0 ? `Working hours removed. ${stillBooked(affected)} Find ${affected === 1 ? "it" : "them"} under Appointments to reschedule or cancel.` : "Working hours removed. Existing bookings are not affected.");
}

export async function addTimeOffAction(form: FormData) {
  const user = await requireUser(["provider"]);
  const typed = { off_date: str(form, "off_date"), reason: str(form, "reason") };
  const { done, affected } = await attempt(() => blockDay(user.id, typed.off_date, typed.reason, seen(form)), HOURS, typed);
  if (!done) return go(HOURS, "confirm", "", { confirm: "day", ...typed });
  return go(HOURS, "success", affected > 0 ? `Day blocked for new bookings. ${stillBooked(affected)} Reschedule or cancel from the list under Days off.` : "Day blocked. Clients can no longer book you on that date.");
}

export async function deleteTimeOffAction(form: FormData) {
  const user = await requireUser(["provider"]);
  run("DELETE FROM time_off WHERE id = ? AND provider_id = ?", num(form, "id"), user.id);
  return go(HOURS, "success", "The day is open for bookings again.");
}

/** Adds a service, or saves changes to one when the form names it. */
export async function saveServiceAction(form: FormData) {
  const user = await requireUser(["provider"]);
  const id = str(form, "id");
  const typed = { name: str(form, "name"), duration_minutes: str(form, "duration_minutes"), description: str(form, "description") };
  const s = await attempt(
    () => validateService({ name: typed.name, description: typed.description, minutes: typed.duration_minutes ? Number(typed.duration_minutes) : NaN }),
    id ? `${SERVICES}/${Number(id)}` : `${SERVICES}/new`,
    typed,
  );
  if (!id) {
    run("INSERT INTO services(provider_id, name, description, duration_minutes) VALUES (?, ?, ?, ?)", user.id, s.name, s.description || null, s.minutes);
    return go(SERVICES, "success", "Service added.");
  }
  if (!one("SELECT 1 FROM services WHERE id = ? AND provider_id = ?", Number(id), user.id)) return go(SERVICES, "error", "That service was not found.");
  run("UPDATE services SET name = ?, description = ?, duration_minutes = ? WHERE id = ? AND provider_id = ?", s.name, s.description || null, s.minutes, Number(id), user.id);
  return go(SERVICES, "success", "Service updated. Appointments already booked keep their name and length.");
}

export async function toggleServiceAction(form: FormData) {
  const user = await requireUser(["provider"]);
  run("UPDATE services SET is_active = 1 - is_active WHERE id = ? AND provider_id = ?", num(form, "id"), user.id);
  return go(SERVICES, "success", "Service updated.");
}

// ---------- Admin ----------

export async function adminCreateUserAction(form: FormData) {
  await requireUser(["admin"]);
  const back = "/admin/users";
  const role = str(form, "role");
  if (!["client", "provider", "admin"].includes(role)) return go(back, "error", "Please choose a role.");
  const { fullName, email, phone, password, specialty, location } = await attempt(
    () => ({
      ...validateAccount(accountFields(form)),
      specialty: limitText(str(form, "specialty"), LIMITS.specialty, "the specialty"),
      location: limitText(str(form, "location"), LIMITS.location, "the location"),
    }),
    back,
  );
  if (one("SELECT 1 FROM users WHERE email = ?", email)) return go(back, "error", "An account with this email already exists.");
  const db = getDb();
  const id = Number(
    db
      .prepare("INSERT INTO users(full_name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)")
      .run(fullName, email, phone || null, hashPassword(password), role).lastInsertRowid,
  );
  if (role === "provider") {
    db.prepare("INSERT INTO provider_profiles(user_id, specialty, location) VALUES (?, ?, ?)").run(
      id,
      specialty || "Service provider",
      location || null,
    );
  }
  return go(back, "success", `${fullName} was added as ${role}.`);
}

export async function adminToggleUserAction(form: FormData) {
  const admin = await requireUser(["admin"]);
  const id = num(form, "id");
  if (id === admin.id) return go("/admin/users", "error", "You cannot deactivate your own account.");
  run("UPDATE users SET is_active = 1 - is_active WHERE id = ?", id);
  run("DELETE FROM sessions WHERE user_id = ? AND (SELECT is_active FROM users WHERE id = ?) = 0", id, id);
  return go("/admin/users", "success", "Account status updated.");
}

export async function saveSettingsAction(form: FormData) {
  await requireUser(["admin"]);
  const input = Object.fromEntries(Object.keys(DEFAULT_SETTINGS).map((key) => [key, str(form, key)]));
  const settings = await attempt(() => validateSettings(input), "/admin/settings");
  transaction(() => {
    for (const [key, value] of Object.entries(settings)) saveSetting(key, value);
  });
  return go("/admin/settings", "success", "Settings saved.");
}

export async function runRemindersAction() {
  await requireUser(["admin"]);
  const n = runReminders();
  return go("/admin/outbox", "success", n === 0 ? "No reminders were due." : `${n} reminder(s) sent.`);
}

export async function markAllReadAction() {
  const user = await requireUser();
  run("UPDATE notifications SET is_read = 1 WHERE user_id = ?", user.id);
  return go("/notifications", "success", "All notifications marked as read.");
}
