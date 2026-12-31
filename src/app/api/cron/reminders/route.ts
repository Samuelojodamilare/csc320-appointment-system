import { getCronSecret, sameSecret } from "@/lib/config";
import { runReminders } from "@/lib/reminders";

// Called on a schedule (for example every 15 minutes by `npm run reminders`,
// Windows Task Scheduler, cron, or a hosting platform's cron feature).
export async function POST(request: Request) {
  const secret = getCronSecret();
  if (!secret) {
    return Response.json({ error: "The reminder endpoint is not configured" }, { status: 503 });
  }
  if (!sameSecret(request.headers.get("authorization") ?? "", `Bearer ${secret}`)) {
    return Response.json({ error: "Unauthorised" }, { status: 401 });
  }
  const sent = runReminders();
  return Response.json({ ok: true, sent, ranAt: new Date().toISOString() });
}
