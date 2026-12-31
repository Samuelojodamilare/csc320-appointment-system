import { runRemindersAction } from "@/app/actions";
import Shell from "@/components/Shell";
import { Flash, type SearchParams } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { all } from "@/lib/db";
import { formatDateTime, formatStamp } from "@/lib/time";

export default async function OutboxPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser(["admin"]);
  const sp = await searchParams;
  const reminders = all<{ id: number; hours_before: number; status: string; created_at: string; reference_code: string; start_at: string; client_name: string }>(
    `SELECT r.*, a.reference_code, a.start_at, c.full_name AS client_name
     FROM reminders r JOIN appointments a ON a.id = r.appointment_id JOIN users c ON c.id = a.client_id
     ORDER BY r.id DESC LIMIT 50`,
  );
  const emails = all<{ id: number; to_email: string; subject: string; body: string; status: string; created_at: string }>(
    "SELECT * FROM email_outbox ORDER BY id DESC LIMIT 50",
  );
  return (
    <Shell user={user}>
      <div className="page-head">
        <div>
          <h1>Reminders and emails</h1>
          <p className="muted">Reminders run automatically. You can also run them now.</p>
        </div>
        <form action={runRemindersAction}>
          <button className="btn" type="submit">
            Run reminders now
          </button>
        </form>
      </div>
      <Flash sp={sp} />
      <div className="card">
        <h2>Reminder log</h2>
        {reminders.length === 0 ? (
          <div className="empty">No reminders yet.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Appointment</th>
                  <th>Client</th>
                  <th>Starts</th>
                  <th>Reminder</th>
                  <th>Logged</th>
                </tr>
              </thead>
              <tbody>
                {reminders.map((r) => (
                  <tr key={r.id}>
                    <td className="mono">{r.reference_code}</td>
                    <td>{r.client_name}</td>
                    <td>{formatDateTime(r.start_at)}</td>
                    <td>
                      {r.hours_before}h before · <span className={`badge ${r.status === "sent" ? "badge-completed" : "badge-no_show"}`}>{r.status}</span>
                    </td>
                    <td className="small">{formatStamp(r.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <div className="card">
        <h2>Email outbox</h2>
        <p className="muted small">
          No mail server is configured, so emails are recorded here with status &quot;logged&quot;. Connecting an SMTP service in <span className="mono">src/lib/notify.ts</span> sends them for real.
        </p>
        {emails.map((e) => (
          <details key={e.id} className="note">
            <summary>
              <strong>{e.subject}</strong> <span className="muted small">to {e.to_email} · {formatStamp(e.created_at)} · {e.status}</span>
            </summary>
            <pre className="mono" style={{ whiteSpace: "pre-wrap", background: "var(--neutral-bg)", padding: 12, borderRadius: 8 }}>
              {e.body}
            </pre>
          </details>
        ))}
      </div>
    </Shell>
  );
}
