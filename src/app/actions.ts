"use server";

import { redirect } from "next/navigation";
import { bookAppointment, cancelAppointment, markAppointment, rescheduleAppointment } from "@/lib/appointments";
import { endSession, requireUser, startSession } from "@/lib/auth";
import { getDb, one, run } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/password";
import { runReminders } from "@/lib/reminders";
import { DEFAULT_SETTINGS, saveSetting } from "@/lib/settings";
import { isValidDate, isValidTime } from "@/lib/time";
import { AppError } from "@/lib/types";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const num = (f: FormData, k: string) => Number(f.get(k));

function go(path: string, kind: "error" | "success", message: string): never {
  redirect(`${path}${path.includes("?") ? "&" : "?"}${kind}=${encodeURIComponent(message)}`);
}

/** Runs a domain action and turns friendly errors into a message on the page. */
function attempt<T>(fn: () => T, onErrorPath: string): T {
  try {
    return fn();
  } catch (e) {
    if (e instanceof AppError) go(onErrorPath, "error", e.message);
    throw e;
  }
}

// ---------- Accounts ----------

export async function loginAction(form: FormData) {
  const email = str(form, "email").toLowerCase();
  const password = str(form, "password");
  const user = one<{ id: number; password_hash: string; is_active: number }>(
    "SELECT id, password_hash, is_active FROM users WHERE email = ?",
    email,
  );
  if (!user || !verifyPassword(password, user.password_hash)) go("/login", "error", "Wrong email or password.");
  if (!user.is_active) go("/login", "error", "This account has been deactivated. Please contact the administrator.");
  await startSession(user.id);
  redirect("/dashboard");
}

export async function registerAction(form: FormData) {
  const fullName = str(form, "full_name");
  const email = str(form, "email").toLowerCase();
  const phone = str(form, "phone");
  const password = str(form, "password");
  const confirm = str(form, "confirm");
  if (fullName.length < 3) go("/register", "error", "Please enter your full name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) go("/register", "error", "Please enter a valid email address.");
  if (phone && !/^[0-9+ ]{7,15}$/.test(phone)) go("/register", "error", "Please enter a valid phone number.");
  if (password.length < 6) go("/register", "error", "Password must be at least 6 characters.");
  if (password !== confirm) go("/register", "error", "The two passwords do not match.");
  if (one("SELECT 1 FROM users WHERE email = ?", email)) go("/register", "error", "An account with this email already exists.");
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
  redirect("/dashboard");
}

export async function logoutAction() {
  await endSession();
  redirect("/login");
}

// ---------- Appointments ----------

export async function bookAction(form: FormData) {
  const user = await requireUser(["client"]);
  const serviceId = num(form, "service_id");
  const date = str(form, "date");
  const back = `/book?service=${serviceId}&date=${date}`;
  const id = attempt(() => bookAppointment(user, serviceId, date, str(form, "time"), str(form, "notes")), back);
  go(`/appointments/${id}`, "success", "Your appointment is booked. A confirmation has been sent.");
}

export async function cancelAction(form: FormData) {
  const user = await requireUser();
  const id = num(form, "appointment_id");
  attempt(() => cancelAppointment(user, id, str(form, "reason")), `/appointments/${id}`);
  go(`/appointments/${id}`, "success", "The appointment has been cancelled.");
}

export async function rescheduleAction(form: FormData) {
  const user = await requireUser();
  const id = num(form, "appointment_id");
  const date = str(form, "date");
  attempt(() => rescheduleAppointment(user, id, date, str(form, "time")), `/appointments/${id}/reschedule?date=${date}`);
  go(`/appointments/${id}`, "success", "The appointment has been moved to the new time.");
}

export async function markAction(form: FormData) {
  const user = await requireUser(["provider", "admin"]);
  const id = num(form, "appointment_id");
  const outcome = str(form, "outcome") === "no_show" ? "no_show" : "completed";
  attempt(() => markAppointment(user, id, outcome), `/appointments/${id}`);
  go(`/appointments/${id}`, "success", outcome === "completed" ? "Marked as completed." : "Marked as no-show.");
}

// ---------- Provider: availability, time off, services ----------

const AV = "/provider/availability";

export async function addAvailabilityAction(form: FormData) {
  const user = await requireUser(["provider"]);
  const day = num(form, "day_of_week");
  const start = str(form, "start_time");
  const end = str(form, "end_time");
  if (!(day >= 0 && day <= 6) || !isValidTime(start) || !isValidTime(end)) go(AV, "error", "Please choose a day, start time and end time.");
  if (start >= end) go(AV, "error", "The end time must be after the start time.");
  const overlap = one(
    "SELECT 1 FROM availability WHERE provider_id = ? AND day_of_week = ? AND start_time < ? AND ? < end_time",
    user.id,
    day,
    end,
    start,
  );
  if (overlap) go(AV, "error", "These hours overlap hours you already have on that day.");
  run("INSERT INTO availability(provider_id, day_of_week, start_time, end_time) VALUES (?, ?, ?, ?)", user.id, day, start, end);
  go(AV, "success", "Working hours added.");
}

export async function deleteAvailabilityAction(form: FormData) {
  const user = await requireUser(["provider"]);
  run("DELETE FROM availability WHERE id = ? AND provider_id = ?", num(form, "id"), user.id);
  go(AV, "success", "Working hours removed. Existing bookings are not affected.");
}

export async function addTimeOffAction(form: FormData) {
  const user = await requireUser(["provider"]);
  const date = str(form, "off_date");
  if (!isValidDate(date)) go(AV, "error", "Please choose a date.");
  if (one("SELECT 1 FROM time_off WHERE provider_id = ? AND off_date = ?", user.id, date)) go(AV, "error", "That day is already blocked.");
  run("INSERT INTO time_off(provider_id, off_date, reason) VALUES (?, ?, ?)", user.id, date, str(form, "reason") || null);
  const clash = one<{ n: number }>(
    "SELECT COUNT(*) AS n FROM appointments WHERE provider_id = ? AND status = 'booked' AND substr(start_at, 1, 10) = ?",
    user.id,
    date,
  );
  go(
    AV,
    "success",
    clash && clash.n > 0
      ? `Day blocked. Note: you still have ${clash.n} booked appointment(s) that day. Cancel or reschedule them from your appointments list.`
      : "Day blocked. Clients can no longer book you on that date.",
  );
}

export async function deleteTimeOffAction(form: FormData) {
  const user = await requireUser(["provider"]);
  run("DELETE FROM time_off WHERE id = ? AND provider_id = ?", num(form, "id"), user.id);
  go(AV, "success", "The day is open for bookings again.");
}

export async function addServiceAction(form: FormData) {
  const user = await requireUser(["provider"]);
  const name = str(form, "name");
  const duration = num(form, "duration_minutes");
  if (name.length < 3) go(AV, "error", "Please enter a service name.");
  if (!(duration >= 10 && duration <= 240)) go(AV, "error", "Duration must be between 10 and 240 minutes.");
  run(
    "INSERT INTO services(provider_id, name, description, duration_minutes) VALUES (?, ?, ?, ?)",
    user.id,
    name,
    str(form, "description") || null,
    duration,
  );
  go(AV, "success", "Service added.");
}

export async function toggleServiceAction(form: FormData) {
  const user = await requireUser(["provider"]);
  run("UPDATE services SET is_active = 1 - is_active WHERE id = ? AND provider_id = ?", num(form, "id"), user.id);
  go(AV, "success", "Service updated.");
}

// ---------- Admin ----------

export async function adminCreateUserAction(form: FormData) {
  await requireUser(["admin"]);
  const back = "/admin/users";
  const fullName = str(form, "full_name");
  const email = str(form, "email").toLowerCase();
  const role = str(form, "role");
  const password = str(form, "password");
  if (!["client", "provider", "admin"].includes(role)) go(back, "error", "Please choose a role.");
  if (fullName.length < 3 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) go(back, "error", "Please enter a name and a valid email.");
  if (password.length < 6) go(back, "error", "Password must be at least 6 characters.");
  if (one("SELECT 1 FROM users WHERE email = ?", email)) go(back, "error", "An account with this email already exists.");
  const db = getDb();
  const id = Number(
    db
      .prepare("INSERT INTO users(full_name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)")
      .run(fullName, email, str(form, "phone") || null, hashPassword(password), role).lastInsertRowid,
  );
  if (role === "provider") {
    db.prepare("INSERT INTO provider_profiles(user_id, specialty, location) VALUES (?, ?, ?)").run(
      id,
      str(form, "specialty") || "Service provider",
      str(form, "location") || null,
    );
  }
  go(back, "success", `${fullName} was added as ${role}.`);
}

export async function adminToggleUserAction(form: FormData) {
  const admin = await requireUser(["admin"]);
  const id = num(form, "id");
  if (id === admin.id) go("/admin/users", "error", "You cannot deactivate your own account.");
  run("UPDATE users SET is_active = 1 - is_active WHERE id = ?", id);
  run("DELETE FROM sessions WHERE user_id = ? AND (SELECT is_active FROM users WHERE id = ?) = 0", id, id);
  go("/admin/users", "success", "Account status updated.");
}

export async function saveSettingsAction(form: FormData) {
  await requireUser(["admin"]);
  for (const key of Object.keys(DEFAULT_SETTINGS)) {
    const value = str(form, key);
    if (key !== "organisation_name" && key !== "reminder_hours" && !(Number(value) >= 0)) {
      go("/admin/settings", "error", "Please enter numbers only for the time settings.");
    }
    if (key === "reminder_hours" && !/^\s*\d+(\s*,\s*\d+)*\s*$/.test(value)) {
      go("/admin/settings", "error", "Reminder hours should look like 24,1");
    }
    saveSetting(key, value);
  }
  go("/admin/settings", "success", "Settings saved.");
}

export async function runRemindersAction() {
  await requireUser(["admin"]);
  const n = runReminders();
  go("/admin/outbox", "success", n === 0 ? "No reminders were due." : `${n} reminder(s) sent.`);
}

export async function markAllReadAction() {
  const user = await requireUser();
  run("UPDATE notifications SET is_read = 1 WHERE user_id = ?", user.id);
  go("/notifications", "success", "All notifications marked as read.");
}
