import Link from "next/link";
import { redirect } from "next/navigation";
import Shell from "@/components/Shell";
import { AppointmentTable, StatusBadge } from "@/components/ui";
import { APPOINTMENT_SELECT, countAfterToday, countUpcoming } from "@/lib/appointments";
import { requireUser } from "@/lib/auth";
import { all, one } from "@/lib/db";
import { runReminders } from "@/lib/reminders";
import { formatDateTime, formatStamp, formatTime, nowLocal, todayLocal } from "@/lib/time";
import type { AppointmentRow } from "@/lib/types";

export default async function Dashboard() {
  const user = await requireUser();
  if (user.role === "admin") redirect("/admin");
  runReminders();
  const now = nowLocal();
  const today = todayLocal();

  if (user.role === "client") {
    const upcoming = all<AppointmentRow>(`${APPOINTMENT_SELECT} WHERE a.client_id = ? AND a.status = 'booked' AND a.end_at >= ? ORDER BY a.start_at LIMIT 5`, user.id, now);
    const counts = one<{ done: number; cancelled: number }>(
      "SELECT SUM(status = 'completed') AS done, SUM(status = 'cancelled') AS cancelled FROM appointments WHERE client_id = ?",
      user.id,
    );
    const notes = all<{ id: number; title: string; message: string; created_at: string; is_read: number }>(
      "SELECT * FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 4",
      user.id,
    );
    const next = upcoming[0];
    return (
      <Shell user={user}>
        <div className="page-head">
          <div>
            <h1>Hello, {user.full_name.split(" ")[0]}</h1>
            <p className="muted">Here is what is coming up.</p>
          </div>
          <Link href="/book" className="btn">
            + Book appointment
          </Link>
        </div>
        <div className="grid grid-4" style={{ marginBottom: 18 }}>
          <div className="stat hue-periwinkle">
            <div className="stat-value">{countUpcoming(user.id, now)}</div>
            <div className="stat-label">Upcoming</div>
          </div>
          <div className="stat hue-mint">
            <div className="stat-value">{counts?.done ?? 0}</div>
            <div className="stat-label">Completed</div>
          </div>
          <div className="stat hue-peach">
            <div className="stat-value">{counts?.cancelled ?? 0}</div>
            <div className="stat-label">Cancelled</div>
          </div>
        </div>
        <div className="grid grid-2">
          <div className="card">
            <h2>Next appointment</h2>
            {next ? (
              <>
                <p style={{ fontSize: "1.1rem", fontWeight: 600 }}>{formatDateTime(next.start_at)}</p>
                <p>
                  {next.service_name} with {next.provider_name}
                  <br />
                  <span className="muted small">{next.location}</span>
                </p>
                <div className="row">
                  <StatusBadge status={next.status} />
                  <span className="mono muted">{next.reference_code}</span>
                </div>
                <Link href={`/appointments/${next.id}`} className="btn btn-outline btn-small" style={{ marginTop: 12 }}>
                  View or change
                </Link>
              </>
            ) : (
              <div className="empty">
                You have no upcoming appointments. <Link href="/book">Book one now</Link>.
              </div>
            )}
          </div>
          <div className="card">
            <div className="spread">
              <h2>Latest notifications</h2>
              <Link href="/notifications" className="small">
                See all
              </Link>
            </div>
            {notes.length === 0 && <div className="empty">Nothing yet.</div>}
            {notes.map((n) => (
              <div key={n.id} className={`note ${n.is_read ? "" : "unread"}`}>
                <strong>{n.title}</strong>
                <div className="small">{n.message}</div>
                <div className="small muted">{formatStamp(n.created_at)}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <h2>Upcoming appointments</h2>
          <AppointmentTable rows={upcoming} role="client" />
        </div>
      </Shell>
    );
  }

  // Provider dashboard
  const todays = all<AppointmentRow>(`${APPOINTMENT_SELECT} WHERE a.provider_id = ? AND substr(a.start_at,1,10) = ? AND a.status <> 'cancelled' ORDER BY a.start_at`, user.id, today);
  const week = all<AppointmentRow>(
    `${APPOINTMENT_SELECT} WHERE a.provider_id = ? AND a.status = 'booked' AND substr(a.start_at,1,10) > ? ORDER BY a.start_at LIMIT 10`,
    user.id,
    today,
  );
  const toClose = one<{ n: number }>("SELECT COUNT(*) AS n FROM appointments WHERE provider_id = ? AND status = 'booked' AND start_at <= ?", user.id, now)?.n ?? 0;
  return (
    <Shell user={user}>
      <div className="page-head">
        <div>
          <h1>Good day, {user.full_name}</h1>
          <p className="muted">Your schedule for today and the days ahead.</p>
        </div>
        <Link href="/provider/availability" className="btn btn-outline">
          Manage availability
        </Link>
      </div>
      {toClose > 0 && (
        <div className="alert alert-info">
          {toClose} past appointment(s) still need to be marked as completed or no-show. Open them from the appointments list.
        </div>
      )}
      <div className="grid grid-4" style={{ marginBottom: 18 }}>
        <div className="stat hue-lavender">
          <div className="stat-value">{todays.length}</div>
          <div className="stat-label">Today</div>
        </div>
        <div className="stat hue-periwinkle">
          <div className="stat-value">{countAfterToday(user.id, today)}</div>
          <div className="stat-label">Coming up</div>
        </div>
      </div>
      <div className="card">
        <h2>Today</h2>
        {todays.length === 0 ? (
          <div className="empty">No appointments today.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <tbody>
                {todays.map((a) => (
                  <tr key={a.id}>
                    <td style={{ width: 130, fontWeight: 600 }}>
                      {formatTime(a.start_at)} - {formatTime(a.end_at)}
                    </td>
                    <td>
                      {a.client_name}
                      <div className="muted small">{a.service_name}</div>
                    </td>
                    <td>
                      <StatusBadge status={a.status} />
                    </td>
                    <td>
                      <Link href={`/appointments/${a.id}`} className="btn btn-outline btn-small">
                        Open
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <div className="card">
        <h2>Coming up</h2>
        <AppointmentTable rows={week} role="provider" />
      </div>
    </Shell>
  );
}
