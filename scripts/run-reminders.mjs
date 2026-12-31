// Triggers the reminder job on a running app. Schedule this every 15 minutes
// with cron (Linux/macOS) or Task Scheduler (Windows), e.g.:
//   */15 * * * *  cd /path/to/app && npm run reminders
// CRON_SECRET and APP_URL come from the terminal, .env.local or .env.
import "./load-env.mjs";

const url = (process.env.APP_URL || "http://localhost:3000") + "/api/cron/reminders";
const secret = process.env.CRON_SECRET?.trim() ?? "";
if (secret.length < 16) {
  console.error("CRON_SECRET is missing or too short. Set the same value of at least 16 characters for the app and this script (see .env.example).");
  process.exit(1);
}

try {
  const res = await fetch(url, { method: "POST", headers: { Authorization: `Bearer ${secret}` } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${res.status} ${body.error ?? ""}`.trim());
  console.log(`Reminder run finished: ${body.sent} reminder(s) sent.`);
} catch (e) {
  console.error(`Reminder run failed at ${url}: ${e.cause?.code ?? e.message}`);
  process.exitCode = 1;
}
