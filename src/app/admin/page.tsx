import Link from "next/link";
import { runRemindersAction } from "@/app/actions";
import Shell from "@/components/Shell";
import { AppointmentTable, Flash, STATUS_LABEL, type SearchParams } from "@/components/ui";
import { APPOINTMENT_SELECT } from "@/lib/appointments";
import { requireUser } from "@/lib/auth";
import { all, one } from "@/lib/db";
import { runReminders } from "@/lib/reminders";
import { nowLocal, todayLocal } from "@/lib/time";
import type { AppointmentRow } from "@/lib/types";

export default async function AdminHome({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser(["admin"]);
  runReminders();
  const sp = await searchParams;
  const today = todayLocal();
  const now = nowLocal();
  const n = (sql: string, ...p: (string | number)[]) => one<{ n: number }>(sql, ...p)?.n ?? 0;
  const stats = [
    ["Clients", n("SELECT COUNT(*) AS n FROM users WHERE role = 'client'"), ""],
    ["Providers", n("SELECT COUNT(*) AS n FROM users WHERE role = 'provider'"), ""],
    ["Appointments today", n("SELECT COUNT(*) AS n FROM appointments WHERE substr(start_at,1,10) = ? AND status <> 'cancelled'", today), "hue-lavender"],
    ["Upcoming bookings", n("SELECT COUNT(*) AS n FROM appointments WHERE status = 'booked' AND start_at > ?", now), "hue-periwinkle"],
  ];
  const byStatus = all<{ status: string; n: number }>("SELECT status, COUNT(*) AS n FROM appointments GROUP BY status");
  const total = byStatus.reduce((s, r) => s + r.n, 0) || 1;
  const byProvider = all<{ name: string; booked: number; completed: number; cancelled: number; no_show: number }>(
    `SELECT u.full_name AS name, SUM(a.status='booked') AS booked, SUM(a.status='completed') AS completed,
            SUM(a.status='cancelled') AS cancelled, SUM(a.status='no_show') AS no_show
     FROM users u LEFT JOIN appointments a ON a.provider_id = u.id
     WHERE u.role = 'provider' GROUP BY u.id ORDER BY u.full_name`,
  );
  const recent = all<AppointmentRow>(`${APPOINTMENT_SELECT} ORDER BY a.created_at DESC, a.id DESC LIMIT 6`);
  const colors: Record<string, string> = { booked: "var(--success-text)", completed: "var(--plum)", cancelled: "var(--danger-text)", no_show: "var(--warning-text)" };
  return (
    <Shell user={user}>
      <div className="page-head">
        <div>
          <h1>Admin overview</h1>
          <p className="muted">How the booking system is being used.</p>
        </div>
        <form action={runRemindersAction}>
          <button className="btn btn-outline" type="submit">
            Run reminders now
          </button>
        </form>
      </div>
      <Flash sp={sp} />
      <div className="grid grid-4" style={{ marginBottom: 18 }}>
        {stats.map(([label, value, hue]) => (
          <div className={`stat ${hue}`} key={label}>
            <div className="stat-value">{value}</div>
            <div className="stat-label">{label}</div>
          </div>
        ))}
      </div>
      <div className="grid grid-2">
        <div className="card">
          <h2>Appointments by status</h2>
          {byStatus.map((r) => (
            <div key={r.status} style={{ marginBottom: 10 }}>
              <div className="spread small">
                <span>{STATUS_LABEL[r.status]}</span>
                <span>{r.n}</span>
              </div>
              <div style={{ background: "var(--neutral-bg)", borderRadius: 6, height: 10 }}>
                <div style={{ width: `${(r.n / total) * 100}%`, background: colors[r.status], height: 10, borderRadius: 6 }} />
              </div>
            </div>
          ))}
        </div>
        <div className="card">
          <h2>By provider</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Provider</th>
                  <th>Confirmed</th>
                  <th>Completed</th>
                  <th>Cancelled</th>
                  <th>No-show</th>
                </tr>
              </thead>
              <tbody>
                {byProvider.map((p) => (
                  <tr key={p.name}>
                    <td>{p.name}</td>
                    <td>{p.booked ?? 0}</td>
                    <td>{p.completed ?? 0}</td>
                    <td>{p.cancelled ?? 0}</td>
                    <td>{p.no_show ?? 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <div className="card">
        <div className="spread">
          <h2>Latest bookings</h2>
          <Link href="/appointments?view=all" className="small">
            See all
          </Link>
        </div>
        <AppointmentTable rows={recent} role="admin" />
      </div>
    </Shell>
  );
}
