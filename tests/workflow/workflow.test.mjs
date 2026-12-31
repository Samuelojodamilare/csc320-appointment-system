// End-to-end regression checks against the production build, for all three roles.
// The steps share one temporary database and run in order.
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { hashPassword } from "../../src/lib/password.ts";
import { Browser } from "../helpers/browser.mjs";
import { startServer } from "../helpers/server.mjs";

const SECRET = "workflow-test-secret";
const day = (n) => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(new Date(Date.now() + n * 864e5));
const weekday = (date) => new Date(`${date}T00:00Z`).getUTCDay();
const workday = (n) => {
  while ([0, 6].includes(weekday(day(n)))) n++;
  return day(n);
};
const D1 = workday(7);
const D2 = workday(14);
const AV = "/provider/availability";
const SV = "/provider/services";

test("workflows", { timeout: 90_000 }, async (t) => {
  const server = await startServer({ CRON_SECRET: SECRET });
  t.after(server.stop);
  const db = (sql, ...p) => {
    const d = new DatabaseSync(process.env.DATABASE_PATH, { readOnly: true });
    try {
      return d.prepare(sql).get(...p);
    } finally {
      d.close();
    }
  };
  const write = (sql, ...p) => {
    const d = new DatabaseSync(process.env.DATABASE_PATH);
    try {
      d.exec("PRAGMA busy_timeout = 5000");
      return Number(d.prepare(sql).run(...p).lastInsertRowid);
    } finally {
      d.close();
    }
  };
  const visitor = () => new Browser(server.base);
  /** Reports one named check; later checks still run if it fails. */
  const check = (name, ok, detail = "") => t.test(name, () => assert.ok(ok, String(detail)));
  const signInWith = async (email, password) => visitor().login(email, password);
  const signIn = async (email) => signInWith(email);

  // ---- Public pages and accounts ----
  const guest = visitor();
  await guest.get("/");
  await check("public landing page", guest.status === 200 && guest.text.includes("Create an account"));
  for (const p of ["/dashboard", "/book", "/admin", AV, SV, "/notifications"]) {
    await guest.get(p);
    await check(`signed-out visitor to ${p} is sent to login`, guest.url.startsWith("/login"), guest.url);
  }
  await guest.login("client@demo.test", "wrong");
  await check("wrong password is refused", guest.text.includes("Wrong email or password") && !guest.cookie);
  const person = { full_name: "Test Person", email: "new.client@example.test", password: "password123", confirm: "password123" };
  const newcomer = visitor();
  await newcomer.get("/register");
  await newcomer.submit('name="confirm"', { ...person, confirm: "different" });
  await check("mismatched passwords are refused", newcomer.text.includes("do not match"));
  await newcomer.get("/register");
  await newcomer.submit('name="confirm"', person);
  await check("registration signs in as a client", newcomer.url.startsWith("/dashboard") && newcomer.text.includes("Hello, Test"), newcomer.url);
  await guest.get("/register");
  await guest.submit('name="confirm"', { ...person, role: "admin" });
  await check("duplicate email is refused", guest.text.includes("already exists"));
  await guest.get("/register");
  await guest.submit('name="confirm"', { ...person, email: "sneaky@example.test", role: "admin" });
  await check("registration cannot choose a role", db("SELECT role FROM users WHERE email = 'sneaky@example.test'")?.role === "client");

  const client = await signIn("client@demo.test");
  const fatima = await signIn("fatima@demo.test");
  const provider = await signIn("dr.obi@demo.test");
  const admin = await signIn("admin@demo.test");
  await check("client login", client.text.includes("Hello, Chidi"));
  await check("provider login", provider.text.includes("Good day, Dr. Amaka Obi"));
  await check("admin login opens the overview", admin.url.startsWith("/admin"));

  // ---- Role access ----
  for (const [who, user, page] of [
    ["client", client, "/admin"], ["client", client, "/admin/users"], ["client", client, AV], ["client", client, SV], ["client", client, `${SV}/1`],
    ["provider", provider, "/admin/settings"], ["provider", provider, "/book"],
    ["admin", admin, "/book"], ["admin", admin, AV], ["admin", admin, `${SV}/new`],
  ]) {
    await user.get(page);
    await check(`${who} is kept out of ${page}`, user.url !== page, user.url);
  }
  await provider.get(`${SV}/new`);
  await client.submit(provider.form('name="duration_minutes"'), { name: "Forged service", duration_minutes: 30 });
  await check("client cannot submit a provider form", !db("SELECT 1 FROM services WHERE name = 'Forged service'") && client.url === "/dashboard", client.url);
  await admin.get("/admin/settings");
  await provider.submit(admin.form("Save settings"), { ...admin.values("Save settings"), organisation_name: "Forged" });
  await check("provider cannot submit an admin form", db("SELECT value FROM settings WHERE key = 'organisation_name'").value !== "Forged");

  // ---- Booking ----
  await client.get("/book");
  await check("service list", client.text.includes("General consultation") && client.text.includes("Course advising"));
  await client.get(`/book?service=1&date=${D1}`);
  const free = client.slots();
  await check("free slots are shown", free.length > 0);
  await fatima.get(`/book?service=1&date=${D1}`);
  await fatima.pickTime(free[1]);
  const oldPage = fatima.form("Confirm booking");
  await client.pickTime(free[1]);
  await check("the review step shows the choice before anything is saved", ["General consultation", "Dr. Amaka Obi", "Confirm booking", "Nothing is booked until you confirm"].every((t) => client.text.includes(t)) && client.slots().join() === free[1] && !db("SELECT 1 FROM appointments WHERE start_at = ? AND service_id = 1", `${D1}T${free[1]}`));
  await client.submit("Confirm booking", { notes: "Workflow test" });
  const id = client.url.match(/appointments\/(\d+)/)?.[1];
  await check("booking is confirmed", id && client.text.includes("Your appointment is booked"), client.url);
  await check("the confirmation shows the reference and time", client.text.includes("all set") && client.text.includes(db("SELECT reference_code FROM appointments WHERE id = ?", id).reference_code));
  await client.get(`/appointments/${id}`);
  await check("the confirmation is shown only once", !client.text.includes("all set"));
  await fatima.submit(oldPage, { time: free[1], notes: "Keep this note" });
  await check("double booking from an old page is refused", fatima.text.includes("no longer free"));
  await check("a refused booking returns to the free times with the taken one gone", fatima.slots().length > 0 && !fatima.slots().includes(free[1]) && !/name="time"[^>]*checked/.test(fatima.html));
  const draft = fatima.html.match(/name="draft" value="([^"]+)"/)?.[1];
  await fatima.get(`/book?service=1&date=${D1}&time=${free[2]}&draft=${draft}`);
  await check("D16: the note is kept when another time is chosen", /<textarea[^>]*>\s*Keep this note<\/textarea>/.test(fatima.html) && !fatima.text.includes("no longer free"));
  await client.get(`/book?service=1&date=${D1}&draft=${draft}`);
  await check("a note cannot be read from another browser", !client.html.includes("Keep this note"));
  await fatima.get(`/book?service=1&date=${D1}`);
  await check("a taken slot disappears", !fatima.slots().includes(free[1]));

  // ---- Ownership ----
  await fatima.get(`/appointments/${id}`);
  await check("another client cannot view it", fatima.status === 404, fatima.status);
  await provider.get(`/appointments/${id}`);
  await check("its provider can view it", provider.status === 200);
  const otherProvider = await signIn("t.bakare@demo.test");
  await otherProvider.get(`/appointments/${id}`);
  await check("another provider cannot view it", otherProvider.status === 404, otherProvider.status);

  // ---- Reschedule and cancel ----
  await client.get(`/appointments/${id}/reschedule?date=${D1}`);
  await client.submit("Move to this time", { time: free[3] });
  await check("reschedule", client.text.includes("moved to the new time") && client.text.toLowerCase().includes("rescheduled"));
  await fatima.submit(client.form('name="reason"'), { reason: "Not mine" });
  await check("another client cannot cancel it", db("SELECT status FROM appointments WHERE id = ?", id).status === "booked");
  await client.submit('name="reason"', { reason: "" });
  await check("cancelling needs a reason", client.text.includes("Please give a reason"));
  await client.submit('name="reason"', { reason: "Workflow reason" });
  await check("cancel with a reason", client.text.includes("has been cancelled") && client.text.includes("Workflow reason"));
  await client.get("/appointments?view=history");
  await check("history lists the cancelled booking", client.html.includes(`/appointments/${id}"`));
  await client.get("/appointments?view=all&status=completed");
  await check("status filter", client.text.includes("Completed") && !client.html.includes("badge-cancelled"));

  // ---- Provider ----
  await provider.get("/notifications");
  await check("provider is told about booking, move and cancellation", ["New booking", "rescheduled", "cancelled"].every((x) => provider.text.includes(x)));
  await provider.submit("Mark all as read");
  await check("mark all as read", provider.text.includes("marked as read") && !provider.html.includes("note unread"));
  await provider.get("/appointments?view=history");
  const past = [...provider.html.matchAll(/<tr>[\s\S]*?<\/tr>/g)].find((r) => r[0].includes("badge-booked"))?.[0].match(/appointments\/(\d+)/)?.[1];
  await provider.get(`/appointments/${past}`);
  await provider.submit("Mark completed");
  await check("provider completes a past visit", provider.text.includes("Marked as completed"));
  await provider.get(AV);
  await provider.submit('name="day_of_week"', { day_of_week: weekday(D2), start_time: "10:00", end_time: "12:00" });
  await check("overlapping hours are refused", provider.text.includes("overlap"));
  await provider.submit('name="day_of_week"', { day_of_week: weekday(D2), start_time: "18:00", end_time: "19:00" });
  await check("an extra window is added", provider.text.includes("Working hours added"));
  await client.get(`/book?service=1&date=${D2}`);
  await check("the extra window is bookable", client.slots().includes("18:00"));
  await provider.get(AV);
  await provider.submit("6:00 pm to 7:00 pm");
  await check("the window is removed", provider.text.includes("Working hours removed"));
  await provider.submit('name="off_date"', { off_date: D2, reason: "Workflow" });
  await check("a day off is added", provider.text.includes("Day blocked"));
  await client.get(`/book?service=1&date=${D2}`);
  await check("a day off removes slots", client.slots().length === 0 && client.text.includes("not available"));
  await provider.get(AV);
  await provider.submit("Reopen");
  await check("the day is reopened", provider.text.includes("open for bookings again"));
  await provider.get(`${SV}/new`);
  await provider.submit('name="duration_minutes"', { name: "Workflow service", duration_minutes: 45, description: "x" });
  await check("a service is added", provider.text.includes("Service added"));
  await client.get("/book");
  await check("clients see the new service", client.text.includes("Workflow service"));
  await client.get(`/book?service=${db("SELECT id FROM services WHERE name = 'Workflow service'").id}&date=${D2}`);
  const hiddenTime = client.slots()[0];
  await client.pickTime(hiddenTime);
  const hiddenPage = client.form("Confirm booking");
  await provider.get(SV);
  await provider.submit("Hide Workflow service");
  await client.get("/book");
  await check("a hidden service is not offered", !client.text.includes("Workflow service"));
  await client.submit(hiddenPage, { time: hiddenTime });
  await check("a hidden service cannot be booked from an old page", client.text.includes("service is not available"));

  // ---- Admin ----
  await admin.get("/admin");
  await check("admin report", admin.text.includes("Appointments by status") && admin.text.includes("By provider"));
  await admin.get("/appointments?view=all");
  await check("admin sees every client", admin.text.includes("Fatima Bello") && admin.text.includes("Chidi Eze"));
  await admin.get("/admin/users");
  await admin.submit('name="specialty"', { full_name: "New Provider", email: "new.provider@example.test", role: "provider", password: "password123", specialty: "Tester" });
  await check("admin adds a provider", admin.text.includes("was added as provider"));
  const added = await signIn("new.provider@example.test");
  await check("the new provider can log in", added.text.includes("Good day, New Provider"));
  await admin.get("/admin/users");
  await admin.submit(admin.rowForm("new.provider@example.test"));
  await added.get("/dashboard");
  await check("deactivation ends the session", added.url.startsWith("/login"));
  await added.login("new.provider@example.test");
  await check("a deactivated login is refused", added.text.includes("deactivated"));

  // ---- Settings ----
  await admin.get("/admin/settings");
  const defaults = admin.values("Save settings");
  const save = async (changes) => {
    await admin.get("/admin/settings");
    await admin.submit("Save settings", { ...defaults, ...changes });
    return admin;
  };
  await save({ reminder_hours: "abc" });
  await check("bad reminder hours are refused", admin.text.includes("should look like"));
  await save({ cancellation_cutoff_hours: "720" });
  await check("settings are saved", admin.text.includes("Settings saved"));
  await client.get(`/book?service=1&date=${D1}`);
  await client.pickTime(client.slots()[0]);
  await client.submit("Confirm booking");
  await check("the client cutoff follows the settings", client.text.includes("can no longer be changed online"));
  await save({});

  // ---- Reminders and outbox ----
  await admin.get("/admin/outbox");
  await check("outbox and reminder log", admin.text.includes("Email outbox") && admin.text.includes("Booking confirmed"));
  await admin.submit("Run reminders now");
  await check("admin runs reminders", /reminder\(s\) sent|No reminders were due/.test(admin.text));
  const cron = (headers) => fetch(`${server.base}/api/cron/reminders`, { method: "POST", headers }).then((r) => r.status);
  await check("reminder endpoint needs the secret", (await cron({})) === 401 && (await cron({ authorization: "Bearer wrong" })) === 401);
  await check("reminder endpoint accepts the secret", (await cron({ authorization: `Bearer ${SECRET}` })) === 200);
  await check("no duplicate reminders", db("SELECT COUNT(*) AS n FROM (SELECT 1 FROM reminders GROUP BY appointment_id, hours_before HAVING COUNT(*) > 1)").n === 0);

  // ---- Double submission ----
  await fatima.get(`/book?service=1&date=${D2}`);
  const time = fatima.slots()[0];
  await fatima.pickTime(time);
  const twice = fatima.form("Confirm booking");
  const tabs = [visitor(), visitor(), visitor()];
  for (const tab of tabs) tab.cookie = fatima.cookie;
  await Promise.all(tabs.map((tab) => tab.submit(twice, { time })));
  await check("rapid repeated confirmation creates one appointment", db("SELECT COUNT(*) AS n FROM appointments WHERE start_at = ? AND service_id = 1", `${D2}T${time}`).n === 1);

  // ---- Day 2 defects ----
  for (const bad of ["0", "0.5", "", "-5", "1e1", "abc", "241"]) {
    await save({ slot_interval_minutes: bad });
    const stored = db("SELECT value FROM settings WHERE key = 'slot_interval_minutes'").value;
    await check(`D1: slot gap "${bad}" is refused`, !admin.text.includes("Settings saved") && stored === defaults.slot_interval_minutes, `stored "${stored}"`);
    await save({});
  }
  await save({ organisation_name: "Half saved", booking_horizon_days: "0" });
  await check("D1: one bad setting saves nothing", db("SELECT value FROM settings WHERE key = 'organisation_name'").value === defaults.organisation_name);
  await save({});

  await fatima.get(`/book?service=3&date=${D1}`);
  const bakareTime = fatima.slots()[0];
  await fatima.pickTime(bakareTime);
  const bakarePage = fatima.form("Confirm booking");
  await admin.get("/admin/users");
  await admin.submit(admin.rowForm("t.bakare@demo.test"));
  await fatima.submit(bakarePage, { time: bakareTime });
  await check("D2: a deactivated provider cannot be booked from an old page", fatima.text.includes("provider is not available") && !db("SELECT 1 FROM appointments WHERE service_id = 3 AND start_at = ?", `${D1}T${bakareTime}`));
  await admin.get("/admin/users");
  await admin.submit(admin.rowForm("t.bakare@demo.test"));

  await fatima.get(`/book?service=1&date=${D1}`);
  await fatima.pickTime(fatima.slots()[0]);
  await fatima.submit("Confirm booking", { notes: "x".repeat(501) });
  await check("D16: an overlong note is returned to be shortened", fatima.html.includes("x".repeat(501)) && fatima.text.includes("Confirm booking"));
  await check("D4: a 501-character note is refused", fatima.text.includes("500 characters") && db("SELECT MAX(LENGTH(notes)) AS n FROM appointments").n <= 500);

  await fatima.get(`/book?service=1&date=${D1}`);
  await fatima.pickTime(fatima.slots()[0]);
  const [y, m] = day(0).split("-").map(Number);
  const impossible = `${m === 12 ? y + 1 : y}-${String((m % 12) + 1).padStart(2, "0")}-00`;
  await fatima.submit("Confirm booking", { date: impossible, time: "10:00" });
  await check("D5: an impossible date gives a clear message, not a server error", fatima.status === 200 && fatima.text.includes("Please pick a date and a time"), `status ${fatima.status}`);

  // ---- Day 3 defects ----
  const register = async (changes) => {
    const v = visitor();
    await v.get("/register");
    return v.submit('name="confirm"', { ...person, email: "limits@example.test", phone: "", ...changes });
  };
  const account = (email) => db("SELECT * FROM users WHERE email = ?", email);

  // D9: password length
  let v = await register({ password: "1234567", confirm: "1234567" });
  await check("D9: a 7-character password is refused at registration", v.text.includes("at least 8 characters") && !account("limits@example.test"));
  v = await register({ email: "eight@example.test", password: "12345678", confirm: "12345678" });
  await check("D9: an 8-character password is accepted", v.url.startsWith("/dashboard") && account("eight@example.test"));
  const newUser = { full_name: "Admin Made", role: "client", email: "made@example.test" };
  await admin.get("/admin/users");
  await admin.submit('name="specialty"', { ...newUser, password: "1234567" });
  await check("D9: an admin cannot set a 7-character password", admin.text.includes("at least 8 characters") && !account(newUser.email));
  write("INSERT INTO users(full_name, email, password_hash, role) VALUES ('Old User', 'old@example.test', ?, 'client')", hashPassword("abc123"));
  await check("D9: an existing user with a 6-character password can still log in", (await signInWith("old@example.test", "abc123")).text.includes("Hello, Old"));

  // D15: length limits
  v = await register({ full_name: "x".repeat(101) });
  await check("D15: a 101-character name is refused", v.text.includes("100 characters") && !account("limits@example.test"));
  v = await register({ email: `${"x".repeat(250)}@example.test` });
  await check("D15: an overlong email is refused", v.text.includes("254 characters"));
  v = await register({ password: "x".repeat(201), confirm: "x".repeat(201) });
  await check("D15: a 201-character password is refused", v.text.includes("200 characters") && !account("limits@example.test"));
  v = await register({ full_name: "x".repeat(100), password: "x".repeat(200), confirm: "x".repeat(200) });
  await check("D15: values exactly at the limits are accepted", account("limits@example.test")?.full_name.length === 100);
  await admin.get("/admin/users");
  await admin.submit('name="specialty"', { ...newUser, role: "provider", password: "password123", specialty: "x".repeat(101) });
  await check("D15: a 101-character specialty is refused", admin.text.includes("100 characters") && !account(newUser.email));
  await admin.submit('name="specialty"', { ...newUser, role: "provider", password: "password123", location: "x".repeat(121) });
  await check("D15: a 121-character location is refused", admin.text.includes("120 characters") && !account(newUser.email));

  await fatima.get(`/book?service=1&date=${D1}`);
  await fatima.pickTime(fatima.slots()[0]);
  await fatima.submit("Confirm booking");
  const longId = fatima.url.match(/appointments\/(\d+)/)[1];
  await fatima.submit('name="reason"', { reason: "x".repeat(501) });
  await check("D15: a 501-character cancellation reason is refused", fatima.text.includes("500 characters") && db("SELECT status FROM appointments WHERE id = ?", longId).status === "booked");

  // D10: dashboard counts
  const busyClient = write("INSERT INTO users(full_name, email, password_hash, role) VALUES ('Busy Client', 'busy.client@example.test', ?, 'client')", hashPassword("password123"));
  const busyProvider = write("INSERT INTO users(full_name, email, password_hash, role) VALUES ('Busy Provider', 'busy.provider@example.test', ?, 'provider')", hashPassword("password123"));
  for (let i = 1; i <= 12; i++) write("INSERT INTO appointments(reference_code, client_id, provider_id, service_id, start_at, end_at) VALUES (?, ?, ?, 1, ?, ?)", `BUSY-${i}`, busyClient, busyProvider, `${day(i)}T09:00`, `${day(i)}T09:30`);
  await check("D10: a client with 12 upcoming appointments sees 12", / 12 Upcoming/.test((await signIn("busy.client@example.test")).text));
  await check("D10: a provider with 12 coming appointments sees 12", /12 confirmed after today/.test((await signIn("busy.provider@example.test")).text));

  // D12: crafted messages
  for (const kind of ["success", "error"]) {
    v = visitor();
    await v.get(`/login?${kind}=Call+0800-FAKE`);
    await check(`D12: a crafted "${kind}" link shows nothing`, v.status === 200 && !v.text.includes("0800-FAKE"));
  }
  await client.get(`/appointments/${id}?success=Your+refund+is+ready`);
  await check("D12: a crafted link shows nothing to a signed-in user", client.status === 200 && !client.text.includes("refund is ready"));
  v = visitor();
  await v.login("nobody@example.test");
  const messageUrl = v.url;
  await check("D12: real messages are still shown, and are not in the address", v.text.includes("Wrong email or password") && !/wrong/i.test(messageUrl), messageUrl);
  const stranger = visitor();
  await stranger.get(messageUrl);
  await check("D12: another person opening the same address sees no message", !stranger.text.includes("Wrong email or password"));
  await v.get("/login");
  await check("D12: the message does not follow the user to other pages", !v.text.includes("Wrong email or password"));

  // D13: expired sessions
  write("INSERT INTO sessions(token, user_id, expires_at) VALUES ('expired-token', 1, ?)", new Date(Date.now() - 1000).toISOString());
  v = visitor();
  v.cookie = "oasms_session=expired-token";
  await v.get("/dashboard");
  await check("an expired session is not accepted", v.url.startsWith("/login"));
  await signIn("fatima@demo.test");
  await check("D13: expired sessions are deleted at the next login", !db("SELECT 1 FROM sessions WHERE token = 'expired-token'"));
  await client.get("/dashboard");
  await check("D13: valid sessions survive the clean-up", client.url === "/dashboard", client.url);

  // ---- Day 4: landing page, return path and D16 ----
  v = visitor();
  await v.get("/");
  await check("landing page lists real bookable services and providers", ["General consultation", "Dr. Amaka Obi", "Soonest opening"].every((t) => v.text.includes(t)) && v.html.includes('href="/book"'));
  await check("landing page shows no client details", !/Chidi|Fatima|@demo\.test/.test(v.html));
  const hidden = db("SELECT s.name, s.id FROM services s JOIN users u ON u.id = s.provider_id WHERE s.is_active = 0 OR u.is_active = 0");
  await check("landing page leaves out unavailable services", hidden && !v.html.includes(`/book?service=${hidden.id}&`), JSON.stringify(hidden));
  const offer = v.html.match(/href="(\/book\?service=\d+&amp;date=[\d-]+)"/)[1].replace("&amp;", "&");
  const first = v.html.match(/Next free:[\s\S]*?<strong>([\s\S]*?)<\/strong>/)[1];
  await v.get(offer);
  await check("a visitor who picks a time is asked to log in first", v.url.startsWith("/login?next=") && v.text.includes("continue with your booking"), v.url);
  await v.submit('name="password"', { email: "fatima@demo.test", password: "wrong-password" });
  await check("D16: a failed login keeps the email but never the password", v.values('name="password"').email === "fatima@demo.test" && !v.html.includes("wrong-password") && !decodeURIComponent(v.notice).includes("wrong-password"));
  await v.submit('name="password"', { email: "fatima@demo.test", password: "password123" });
  await check("after logging in the visitor returns to the chosen service and day", v.url === offer && v.slots().length > 0, `${v.url} ${first}`);
  await check("no booking time is chosen for the client", !/name="time"[^>]*checked/.test(v.html) && !/checked[^>]*name="time"/.test(v.html));
  const slot = v.slots().at(-1);
  const picker = visitor();
  await picker.get(`${offer}&time=${slot}`);
  await picker.submit('name="password"', { email: "fatima@demo.test", password: "password123" });
  await check("a time chosen on the landing page survives logging in", picker.url === `${offer}&time=${slot}` && picker.slots().join() === slot && picker.text.includes("Confirm booking"), `${picker.url} ${picker.slots()}`);
  await picker.get(`${offer}&time=03:07`);
  await check("a chosen time that is not free is explained and not selected", picker.text.includes("no longer free") && picker.slots().length > 0 && picker.slots().join() === v.slots().join() && !picker.text.includes("Confirm booking") && !/name="time"[^>]*checked/.test(picker.html), `${picker.url} [${picker.slots()}] ${picker.text.includes("no longer free")}`);

  // ---- Day 5: booking steps ----
  await save({ booking_horizon_days: "90" });
  await picker.get("/book?service=1");
  await check("booking opens on the first day with free times", picker.slots().length > 0 && /aria-current="true"/.test(picker.html));
  const later = picker.html.match(/<a[^>]*aria-label="Later weeks"[^>]*>/)?.[0].match(/href="([^"]+)"/)?.[1].replaceAll("&amp;", "&");
  const before = picker.slots().join();
  await picker.get(later ?? "/book");
  await check("turning the calendar keeps the chosen day", later && picker.slots().join() === before && !/aria-current="true"/.test(picker.html), later);
  await picker.get("/book?service=1&page=999");
  await check("a calendar page beyond the booking limit shows the last one", picker.status === 200 && !picker.html.includes('aria-label="Later weeks"'));
  await save({});
  await picker.get("/book?service=1&page=x");
  await check("a nonsense calendar page is ignored", picker.status === 200 && picker.slots().length > 0);
  await picker.get(`/book?service=1&date=not-a-date&time=${slot}`);
  await check("a time without a valid date never reaches the review", !picker.text.includes("Confirm booking"));
  await picker.get(offer);
  await picker.pickTime(slot);
  const expired = picker.form("Confirm booking");
  const signedOut = visitor();
  await signedOut.submit(expired);
  await check("confirming after the session ends asks to log in and keeps the time", signedOut.url.startsWith("/login?next=") && decodeURIComponent(signedOut.url).includes(`time=${slot}`), signedOut.url);
  await fatima.get("/login?next=%2Fbook");
  await check("a signed-in client following a login link goes to booking", fatima.url === "/book", fatima.url);

  v = visitor();
  await v.get(`/register?next=${encodeURIComponent(offer)}`);
  await v.submit('name="confirm"', { full_name: "Typed Name", email: "typed@example.test", phone: "08012345678", password: "password123", confirm: "different123" });
  const kept = v.values('name="confirm"');
  await check("D16: a failed registration keeps the name, email and phone", kept.full_name === "Typed Name" && kept.email === "typed@example.test" && kept.phone === "08012345678", JSON.stringify(kept));
  await check("D16: a failed registration never returns the passwords", !/password123|different123/.test(v.html + decodeURIComponent(v.notice)));
  await v.submit('name="confirm"', { full_name: "x".repeat(5000), email: "typed@example.test", phone: "", password: "password123", confirm: "password123" });
  await check("D16: the message is still shown when the typed text is too large to keep", v.text.includes("100 characters"));
  await v.submit('name="confirm"', { full_name: "Typed Name", email: "typed@example.test", phone: "", password: "password123", confirm: "password123" });
  await check("a new client returns to the chosen service and day", v.url === offer && account("typed@example.test"), v.url);
  for (const evil of ["https://evil.example", "//evil.example", "/book@evil.example", "/admin"]) {
    v = visitor();
    await v.get(`/login?next=${encodeURIComponent(evil)}`);
    await check(`login ignores the return address ${evil}`, v.status === 200 && !v.html.includes('name="next"'));
    await v.submit('name="password"', { next: evil, email: "fatima@demo.test", password: "password123" });
    await check(`login never sends anyone to ${evil}`, v.url === "/dashboard", v.url);
  }

  // D6: login limit (last, because it locks these accounts)
  for (const [label, email] of [["an existing", "eight@example.test"], ["an unknown", "ghost@example.test"]]) {
    for (let i = 1; i <= 5; i++) {
      v = await signInWith(email, `guess-${i}`);
      if (i === 4) await check(`D6: 4 failures do not lock ${label} account`, v.text.includes("Wrong email or password"), v.text);
    }
    v = await signInWith(email, "12345678");
    await check(`D6: after 5 failures ${label} account is paused, even with the right password`, /Too many failed attempts.*15 minutes/.test(v.text) && !v.cookie, v.url);
  }
  await check("D6: letter case and spaces do not avoid the limit", (await signInWith(" EIGHT@Example.test ", "12345678")).text.includes("Too many failed attempts"));
  await check("D6: other accounts can still log in", (await signIn("fatima@demo.test")).text.includes("Hello, Fatima"));

  // ---- Account menu ----
  for (const [who, email, role] of [["Client", "client@demo.test", "client"], ["Provider", "dr.obi@demo.test", "provider"], ["Admin", "admin@demo.test", "admin"]]) {
    const v = await signIn(email);
    const menu = v.html.match(/<div class="account"[\s\S]*?<\/form>/)?.[0] ?? "";
    await check(`${who} account menu shows who is signed in`, menu.includes(email) && menu.includes(`role-chip">${role}<`) && /class="avatar"[^>]*>[A-Z]{1,2}</.test(menu));
    await check(`${who} account menu has working actions only`, menu.includes('href="/notifications"') && menu.includes("Log out") && menu.includes('href="/profile"'));
  }

  // ---- Client dashboard ----
  const dash = await signIn("fatima@demo.test");
  const own = (extra) => db(`SELECT COUNT(*) AS n FROM appointments a JOIN users u ON u.id = a.client_id WHERE u.email = 'fatima@demo.test' AND ${extra}`).n;
  await check("dashboard counts match the database", dash.text.includes(` ${own("a.status = 'completed'")} Completed`) && dash.text.includes(` ${own("a.status = 'cancelled'")} Cancelled`));
  const fresh = visitor();
  await fresh.get("/register");
  await fresh.submit('name="confirm"', { full_name: "Dr. Zainab Musa", email: "zainab@example.test", phone: "", password: "password123", confirm: "password123" });
  await check("a new client sees a helpful empty dashboard", ["Hello, Zainab", " 0 Upcoming", "Nothing booked yet", "Find a time", "Welcome (unread)"].every((t) => fresh.text.includes(t)), fresh.text.slice(0, 400));
  await check("the dashboard offers only links that work", (await Promise.all([...new Set([...dash.html.matchAll(/<a[^>]*href="(\/[^"#]*)"/g)].map((m) => m[1].replaceAll("&amp;", "&")))].map(async (href) => { const v = visitor(); v.cookie = dash.cookie; return (await v.get(href)).status; }))).every((s) => s === 200));

  await dash.get("/dashboard");
  const noteLink = dash.html.match(/href="(\/notifications\?open=(\d+)#note-\d+)"/);
  const full = noteLink && db("SELECT message FROM notifications WHERE id = ?", Number(noteLink[2])).message;
  if (noteLink) await dash.get(noteLink[1].split("#")[0]);
  await check("a dashboard notification opens in full", Boolean(noteLink) && dash.text.includes(full) && dash.html.includes(`id="note-${noteLink[2]}"`) && (dash.html.match(/class="[^"]*note-opened/g) ?? []).length === 1);
  await dash.get("/notifications?open=1' OR 1=1");
  await check("a bad notification link still shows the page", dash.status === 200 && !/class="[^"]*note-opened/.test(dash.html));

  // ---- Admin overview ----
  const boss = await signIn("admin@demo.test");
  const num = (sql) => db(`SELECT COUNT(*) AS n FROM ${sql}`).n;
  await check("admin figures match the database", [
    ` ${num("users WHERE role = 'client'")} Clients`,
    ` ${num("users WHERE role = 'provider'")} Providers`,
    ` ${num("appointments")} Total appointments`,
  ].every((t) => boss.text.includes(t)), boss.text.slice(0, 600));
  await check("the status chart names every status with its count", [["Confirmed", "booked"], ["Completed", "completed"], ["Cancelled", "cancelled"], ["No-show", "no_show"]].every(([label, s]) => {
    const n = num(`appointments WHERE status = '${s}'`);
    return boss.html.includes(`aria-label="${label}: ${n} appointment${n === 1 ? "" : "s"}"`);
  }));
  const obi = num("appointments a JOIN users u ON u.id = a.provider_id WHERE u.email = 'dr.obi@demo.test'");
  await check("the provider chart shows each provider's total", new RegExp(`Dr\\. Amaka Obi ${obi} appointments?`).test(boss.text), boss.text.slice(600, 1600));
  await check("recent bookings offer a View action each", (boss.html.match(/aria-label="View [^"]+ for [^"]+"/g) ?? []).length === 6);
  await check("the overview offers only links that work", (await Promise.all([...new Set([...boss.html.matchAll(/<a[^>]*href="(\/[^"#]*)"/g)].map((m) => m[1].replaceAll("&amp;", "&")))].map(async (href) => { const v = visitor(); v.cookie = boss.cookie; return (await v.get(href)).status; }))).every((s) => s === 200));

  // ---- Admin sidebar ----
  const LABELS = ["Overview", "All appointments", "Users", "Reminders & emails", "Settings"];
  const sideOf = (html) => html.match(/<aside id="staff-sidebar"[\s\S]*?<\/aside>/)?.[0] ?? "";
  const oneId = db("SELECT MIN(id) AS id FROM appointments WHERE status = 'booked'").id;
  for (const [path, current] of [
    ["/admin", "Overview"], ["/appointments", "All appointments"], [`/appointments/${oneId}`, "All appointments"], [`/appointments/${oneId}/reschedule`, "All appointments"],
    ["/admin/users", "Users"], ["/admin/outbox", "Reminders & emails"], ["/admin/settings", "Settings"], ["/notifications", null], ["/profile", null],
  ]) {
    await boss.get(path);
    const side = sideOf(boss.html).replaceAll("&amp;", "&");
    const links = [...side.matchAll(/<a([^>]*)>(?:(?!<\/a>)[\s\S])*?side-label">([^<]+)</g)];
    const marked = links.filter((l) => l[1].includes('aria-current="page"')).map((l) => l[2]);
    await check(`the sidebar is on ${path.replace(String(oneId), "[id]")}`, boss.status === 200 && links.map((l) => l[2]).join() === LABELS.join() && marked.join() === (current ?? ""), JSON.stringify({ status: boss.status, links: links.map((l) => l[2]), marked }));
  }
  const drawer = boss.html.match(/<dialog[\s\S]*?<\/dialog>/)?.[0].replaceAll("&amp;", "&") ?? "";
  await check("the small-screen drawer has the same links and the account actions", [...LABELS, "My profile", "Notifications", "Log out"].every((l) => drawer.includes(l)));
  const page = async (cookie) => (await fetch(`${server.base}/admin/users`, { headers: { cookie } })).text();
  await check("a folded sidebar stays folded on the next page", sideOf(await page(`${boss.cookie}; temora_sidebar=folded`)).includes("is-folded") && !sideOf(await page(boss.cookie)).includes("is-folded"));
  {
    const v = await signIn("client@demo.test");
    await v.get("/appointments");
    await check("clients keep the top navigation", sideOf(v.html) === "" && !v.html.includes("staff-drawer") && v.html.includes('id="site-menu"'));
  }

  // ---- Provider sidebar ----
  const obiNow = await signIn("dr.obi@demo.test");
  const obiId = db("SELECT id FROM users WHERE email = 'dr.obi@demo.test'").id;
  const PROVIDER_LABELS = ["Today", "Appointments", "Availability", "Services"];
  for (const [path, current] of [["/dashboard", "Today"], ["/appointments", "Appointments"], [AV, "Availability"], [SV, "Services"], [`${SV}/new`, "Services"], ["/profile", null]]) {
    await obiNow.get(path);
    const links = [...sideOf(obiNow.html).matchAll(/<a([^>]*)>(?:(?!<\/a>)[\s\S])*?side-label">([^<]+)</g)];
    const marked = links.filter((l) => l[1].includes('aria-current="page"')).map((l) => l[2]);
    await check(`the provider sidebar is on ${path}`, obiNow.status === 200 && links.map((l) => l[2]).join() === PROVIDER_LABELS.join() && marked.join() === (current ?? ""), JSON.stringify(marked));
  }
  await check("a provider's page has no admin links", !/href="\/admin/.test(obiNow.html));
  await check("the fold control comes before the links, beside the logo", [boss.html, obiNow.html].every((h) => sideOf(h).indexOf("side-toggle") < sideOf(h).indexOf("<nav")));

  // ---- Provider dashboard ----
  const clientId = db("SELECT id FROM users WHERE email = 'fatima@demo.test'").id;
  const insert = (code, start, end, status = "booked") => write("INSERT INTO appointments(reference_code, client_id, provider_id, service_id, start_at, end_at, status) VALUES (?, ?, ?, 1, ?, ?, ?)", code, clientId, obiId, start, end, status);
  const waitingNow = () => db("SELECT COUNT(*) AS n FROM appointments WHERE provider_id = ? AND status = 'booked' AND end_at < ?", obiId, new Date(Date.now() + 36e5).toISOString().slice(0, 16)).n;
  const oldest = insert("OUT-1", "2020-01-06T09:00", "2020-01-06T09:30");
  const missed = insert("OUT-2", "2020-01-06T10:00", "2020-01-06T10:30");
  await obiNow.get("/dashboard");
  const tally = () => Number(obiNow.text.match(/(\d+) Waiting for an outcome/)?.[1]);
  await check("the provider's waiting figure matches the records", tally() === waitingNow(), `${tally()} ${waitingNow()}`);
  await boss.get("/admin");
  const waitingAll = db("SELECT COUNT(*) AS n FROM appointments WHERE status = 'booked' AND end_at < ?", new Date(Date.now() + 36e5).toISOString().slice(0, 16)).n;
  await check("the admin's waiting figure uses the same definition", boss.text.includes(`${waitingAll} waiting for an outcome`) || new RegExp(`${waitingAll} [^.]{0,40}outcome`, "i").test(boss.text));
  const ask = obiNow.html.match(/<dialog[^>]*class="outcome"[\s\S]*?<\/dialog>/)?.[0] ?? "";
  await check("the outcome dialog names the appointment and says it is final", ["Fatima Bello", "General consultation", "OUT-1", "2020", "cannot be changed or undone"].every((x) => ask.includes(x)), ask.slice(0, 600));
  await obiNow.submit("OUT-1");
  await check("recording an outcome returns to the dashboard", obiNow.url.startsWith("/dashboard") && obiNow.text.includes("Marked as completed") && db("SELECT status FROM appointments WHERE id = ?", oldest).status === "completed", obiNow.url);
  const noShow = [...obiNow.html.matchAll(/<form[^>]*>([\s\S]*?)<\/form>/g)].map((m) => m[1]).find((f) => f.includes("OUT-2") && f.includes('value="no_show"'));
  await obiNow.submit({ url: "/dashboard", form: noShow });
  await check("a no-show is recorded", db("SELECT status FROM appointments WHERE id = ?", missed).status === "no_show" && obiNow.text.includes("Marked as no-show"));
  await obiNow.submit({ url: "/dashboard", form: noShow }, { outcome: "completed" });
  await check("a recorded outcome cannot be changed", obiNow.text.includes("already closed") && db("SELECT status FROM appointments WHERE id = ?", missed).status === "no_show");
  await fatima.submit({ url: "/dashboard", form: noShow }, { appointment_id: oneId });
  await check("a client cannot record an outcome", db("SELECT status FROM appointments WHERE id = ?", oneId).status === "booked");
  insert("DAY-1", `${day(3)}T07:00`, `${day(3)}T07:30`);
  insert("DAY-2", `${day(3)}T07:30`, `${day(3)}T08:00`, "cancelled");
  await obiNow.get(`/dashboard?day=${day(3)}`);
  const week = obiNow.html.match(/<section id="week"[\s\S]*?<\/section>/)?.[0] ?? "";
  await check("choosing a day lists that day's appointments, cancelled ones too", week.includes("7:00 am") && week.includes("badge-cancelled") && (week.match(/class="visit /g) ?? []).length === db("SELECT COUNT(*) AS n FROM appointments WHERE provider_id = ? AND substr(start_at, 1, 10) = ?", obiId, day(3)).n);
  await obiNow.get("/dashboard?day=nonsense");
  await check("an unknown day shows the next appointments", obiNow.status === 200 && obiNow.text.includes("Next appointments"));

  // ---- Blocking a day that has bookings ----
  await obiNow.get(AV);
  await obiNow.submit('name="off_date"', { off_date: day(3), reason: "x".repeat(201) });
  await check("D17: a 201-character reason is refused and kept in the form", obiNow.text.includes("200 characters") && obiNow.html.includes("x".repeat(201)) && !db("SELECT 1 FROM time_off WHERE off_date = ? AND provider_id = ?", day(3), obiId));
  const isBlocked = () => !!db("SELECT 1 FROM time_off WHERE off_date = ? AND provider_id = ?", day(3), obiId);
  const question = () => obiNow.html.match(/<dialog[^>]*closing-title[\s\S]*?<\/dialog>/)?.[0] ?? "";
  const bookedThatDay = db("SELECT COUNT(*) AS n FROM appointments WHERE provider_id = ? AND status = 'booked' AND substr(start_at, 1, 10) = ?", obiId, day(3)).n;
  await obiNow.submit('name="off_date"', { off_date: day(3), reason: "Away" });
  await check("blocking a booked day asks first and changes nothing", !isBlocked() && question().includes("will not be cancelled") && question().replace(/<!-- -->/g, "").includes(`${bookedThatDay} confirmed appointment`) && question().includes("Fatima Bello"), question().slice(0, 500));
  const yusufNow = await signIn("h.yusuf@demo.test");
  await yusufNow.get(obiNow.url);
  await check("a copied link does not ask anyone else", !yusufNow.html.includes("closing-title"));
  await obiNow.submit('name="seen"');
  await check("the reason survives the question", db("SELECT reason FROM time_off WHERE off_date = ? AND provider_id = ?", day(3), obiId)?.reason === "Away");
  await check("blocking a booked day says what is still booked", obiNow.text.includes("have not been cancelled") || obiNow.text.includes("has not been cancelled"));
  await check("the blocked day lists the appointment, still confirmed", obiNow.text.includes("7:00 am, Fatima Bello") && db("SELECT status FROM appointments WHERE reference_code = 'DAY-1'").status === "booked");
  await obiNow.submit('name="off_date"', { off_date: day(3), reason: "" });
  await check("the same day cannot be blocked twice", obiNow.text.includes("already blocked"));
  await obiNow.submit('name="off_date"', { off_date: day(-1), reason: "" });
  await check("a past day cannot be blocked", obiNow.text.includes("That date has passed"));

  // ---- Removing hours that have bookings ----
  const hoursId = write("INSERT INTO availability(provider_id, day_of_week, start_time, end_time) VALUES (?, ?, '06:30', '07:45')", obiId, weekday(day(3)));
  const hoursLeft = () => !!db("SELECT 1 FROM availability WHERE id = ?", hoursId);
  await obiNow.get(AV);
  await obiNow.submit("6:30 am to 7:45 am");
  await check("removing booked hours asks first and changes nothing", hoursLeft() && question().includes("6:30 am") && question().includes("will not be cancelled"), question().slice(0, 500));
  await obiNow.submit('name="seen"', { seen: "" });
  await check("the question cannot be skipped", hoursLeft() && question() !== "");
  await obiNow.submit('name="seen"');
  await check("after confirming, the hours go and the appointment stays", !hoursLeft() && obiNow.text.includes("Working hours removed") && obiNow.text.includes("not been cancelled") && db("SELECT status FROM appointments WHERE reference_code = 'DAY-1'").status === "booked");
  await obiNow.submit('name="day_of_week"', { day_of_week: 1, start_time: "20:00", end_time: "19:00" });
  await check("hours that end before they start are refused and kept", obiNow.text.includes("must be after") && obiNow.values('name="day_of_week"').start_time === "20:00");

  // ---- Services ----
  const service = (id) => db("SELECT name, description, duration_minutes AS minutes FROM services WHERE id = ?", id);
  const booked = db("SELECT end_at FROM appointments WHERE reference_code = 'DAY-1'").end_at;
  await obiNow.get(`${SV}/1`);
  const editForm = obiNow.form("Save changes");
  await check("the edit form starts with the saved details", obiNow.values("Save changes").name === "General consultation");
  await obiNow.submit("Save changes", { name: "General check-up", duration_minutes: 25, description: "Edited" });
  await check("a service can be edited", obiNow.url.startsWith(SV) && obiNow.text.includes("Service updated") && JSON.stringify({ ...service(1) }) === JSON.stringify({ name: "General check-up", description: "Edited", minutes: 25 }), JSON.stringify(service(1)));
  await check("editing the length does not move booked appointments", db("SELECT end_at FROM appointments WHERE reference_code = 'DAY-1'").end_at === booked);
  await client.get("/book");
  await check("clients see the edited service", client.text.includes("General check-up"));
  const bookedEarlier = db("SELECT id FROM appointments WHERE service_id = 1 AND client_id = (SELECT id FROM users WHERE email = 'client@demo.test')").id;
  await client.get(`/appointments/${bookedEarlier}`);
  await check("D19: existing appointments keep the service name they were booked under", client.text.includes("General consultation") && !client.text.includes("General check-up"));
  for (const [what, changes, message] of [
    ["a 101-character name", { name: "x".repeat(101) }, "100 characters"], ["a 2-character name", { name: "ab" }, "enter a service name"], ["a 501-character description", { description: "x".repeat(501) }, "500 characters"],
    ["5 minutes", { duration_minutes: 5 }, "between 10 and 240"], ["241 minutes", { duration_minutes: 241 }, "between 10 and 240"], ["an empty length", { duration_minutes: "" }, "between 10 and 240"],
  ]) {
    await obiNow.submit(editForm, { name: "Kept name", duration_minutes: 30, description: "Kept text", ...changes });
    await check(`D17: ${what} is refused, and what was typed is kept`, obiNow.url.startsWith(`${SV}/1`) && obiNow.text.includes(message) && obiNow.html.includes("Kept") && service(1).name === "General check-up", obiNow.url);
  }
  const theirs = db("SELECT id, name FROM services WHERE provider_id <> ?", obiId);
  await obiNow.get(`${SV}/${theirs.id}`);
  await check("another provider's service is not found", obiNow.status === 404);
  await obiNow.submit(editForm, { id: theirs.id, name: "Taken over", duration_minutes: 30, description: "" });
  await check("another provider's service cannot be edited", service(theirs.id).name === theirs.name && obiNow.text.includes("was not found"));
  await client.submit(editForm, { name: "Forged", duration_minutes: 30, description: "" });
  await check("a client cannot edit a service", service(1).name === "General check-up");
  await obiNow.submit(editForm, { name: "General consultation", duration_minutes: 30, description: "See the medical officer about a health concern." });

  // ---- D18: long appointment lists ----
  for (let i = 0; i < 230; i++) insert(`PAGE-${i}`, `2021-${String(1 + (i % 12)).padStart(2, "0")}-04T09:00`, `2021-${String(1 + (i % 12)).padStart(2, "0")}-04T09:30`, i % 2 ? "completed" : "cancelled");
  const next = () => obiNow.html.match(/<a[^>]*rel="next"[^>]*>/)?.[0].match(/href="([^"]+)"/)[1].replaceAll("&amp;", "&");
  await obiNow.get("/appointments?view=history&status=completed&q=PAGE-");
  const seen = new Set();
  let pages = 0;
  let filtersKept = true;
  for (let url = "start"; url && pages < 50; url = next()) {
    if (pages++ > 0) await obiNow.get(next());
    for (const [, code] of obiNow.html.matchAll(/>(PAGE-\d+)</g)) seen.add(code);
    filtersKept &&= obiNow.values("Filter").q === "PAGE-" && /value="completed" selected|selected="" value="completed"|value="completed" selected=""/.test(obiNow.html) && !obiNow.html.includes("badge-cancelled");
  }
  await check("D18: the pages together show every matching record", seen.size === 115 && pages === 6, `${seen.size} records on ${pages} pages`);
  await check("D18: search and status are kept from page to page", filtersKept);
  await boss.get("/appointments?view=all&q=PAGE-");
  await check("D18: the total is shown", boss.text.includes("Showing 1 to 20 of 230 appointments"));
  for (const [page, text] of [["12", "221 to 230"], ["999", "221 to 230"], ["-3", "1 to 20"], ["abc", "1 to 20"]]) {
    await boss.get(`/appointments?view=all&q=PAGE-&page=${page}`);
    await check(`D18: page "${page}" opens a real page`, boss.status === 200 && boss.text.includes(`Showing ${text} of 230`));
  }

  // ---- Profile ----
  {
    const v = visitor();
    await v.get("/profile");
    await check("profile needs a login", v.url.startsWith("/login"));
  }
  for (const [who, email] of [["client", "zainab@example.test"], ["provider", "h.yusuf@demo.test"], ["admin", "admin@demo.test"]]) {
    const v = await signIn(email);
    await v.get("/profile");
    const old = v.values("Save name").full_name;
    await v.submit("Save name", { full_name: `${old} Test`, email: "stolen@example.test", role: "admin", id: 1 });
    const now = db("SELECT full_name, role FROM users WHERE email = ?", email);
    await check(`${who} can change their name but not their email or role`, v.text.includes("Your name has been updated") && now?.full_name === `${old} Test` && now.role === who && !db("SELECT 1 FROM users WHERE email = 'stolen@example.test'"));
    await v.submit("Save name", { full_name: old });
  }
  const pf = await signIn("zainab@example.test");
  await pf.get("/profile");
  await check("every profile password field can be shown, and starts hidden", ["current password", "new password", "confirm new password"].every((l) => pf.html.includes(`aria-label="Show ${l}"`)) && (pf.html.match(/type="password"/g) ?? []).length === 3);
  const phone = await signIn("zainab@example.test");
  const laptop = await signIn("zainab@example.test");
  await laptop.get("/profile");
  await laptop.submit('name="current"', { current: "not it", password: "brand new pass", confirm: "brand new pass" });
  await check("a wrong current password is refused", laptop.text.includes("current password is not correct") && !laptop.html.includes("brand new pass"));
  const oldCookie = laptop.cookie;
  await laptop.submit('name="current"', { current: "password123", password: "brand new pass", confirm: "brand new pass" });
  await check("a password change keeps this device logged in with a new session", laptop.text.includes("password has been changed") && laptop.cookie !== oldCookie);
  await phone.get("/dashboard");
  await check("a password change logs out other devices", phone.url.startsWith("/login"));
  await check("only the new password works afterwards", !(await signIn("zainab@example.test")).cookie && (await signInWith("zainab@example.test", "brand new pass")).text.includes("Hello, Zainab"));

  // ---- Log out ----
  const session = client.cookie;
  await client.get("/dashboard");
  await client.submit("Log out");
  const replay = visitor();
  replay.cookie = session;
  await replay.get("/dashboard");
  await check("logging out ends the session", replay.url.startsWith("/login"));
});
