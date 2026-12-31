import Link from "next/link";
import { redirect } from "next/navigation";
import Shell from "@/components/Shell";
import { AppointmentTable, StatusBadge } from "@/components/ui";
import { APPOINTMENT_SELECT, countAfterToday } from "@/lib/appointments";
import { requireUser } from "@/lib/auth";
import { all, one } from "@/lib/db";
import { runReminders } from "@/lib/reminders";
import { formatTime, nowLocal, todayLocal } from "@/lib/time";
import type { AppointmentRow } from "@/lib/types";
import ClientDashboard from "./ClientDashboard";

export default async function Dashboard() {
  const user = await requireUser();
  if (user.role === "admin") redirect("/admin");
  if (user.role === "client") {
    return (
      <Shell user={user}>
        <ClientDashboard user={user} />
      </Shell>
    );
  }

  // Provider dashboard
  runReminders();
  const now = nowLocal();
  const today = todayLocal();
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
