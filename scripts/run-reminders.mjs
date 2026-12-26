// Triggers the reminder job on a running app. Schedule this every 15 minutes
// with cron (Linux/macOS) or Task Scheduler (Windows), e.g.:
//   */15 * * * *  cd /path/to/app && npm run reminders
const url = (process.env.APP_URL || "http://localhost:3000") + "/api/cron/reminders";
const secret = process.env.CRON_SECRET || "change-me";

const res = await fetch(url, { method: "POST", headers: { Authorization: `Bearer ${secret}` } });
const body = await res.json().catch(() => ({}));
if (!res.ok) {
  console.error("Reminder run failed:", res.status, body);
  process.exit(1);
}
console.log(`Reminder run finished: ${body.sent} reminder(s) sent.`);
