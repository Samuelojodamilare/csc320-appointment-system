import Link from "next/link";
import { markAllReadAction } from "@/app/actions";
import Shell from "@/components/Shell";
import { Flash, param, type SearchParams } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { all } from "@/lib/db";
import { runReminders } from "@/lib/reminders";
import { formatStamp } from "@/lib/time";

export default async function NotificationsPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  runReminders();
  const sp = await searchParams;
  const opened = Number(param(sp, "open"));
  const notes = all<{ id: number; title: string; message: string; link: string | null; is_read: number; created_at: string }>(
    "SELECT * FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 100",
    user.id,
  );
  return (
    <Shell user={user}>
      <div className="page-head">
        <div>
          <h1>Notifications</h1>
          <p className="muted">Booking confirmations, changes, cancellations and reminders.</p>
        </div>
        <form action={markAllReadAction}>
          <button className="btn btn-outline" type="submit">
            Mark all as read
          </button>
        </form>
      </div>
      <Flash sp={sp} />
      <div className="card">
        {notes.length === 0 && <div className="empty">No notifications yet.</div>}
        {notes.map((n) => (
          <div key={n.id} id={`note-${n.id}`} className={`note ${n.is_read ? "" : "unread"} ${n.id === opened ? "note-opened" : ""}`} aria-current={n.id === opened || undefined}>
            <div className="spread">
              <strong>{n.title}</strong>
              <span className="small muted">{formatStamp(n.created_at)}</span>
            </div>
            <div>{n.message}</div>
            {n.link && (
              <Link href={n.link} className="small">
                Open
              </Link>
            )}
          </div>
        ))}
      </div>
    </Shell>
  );
}
