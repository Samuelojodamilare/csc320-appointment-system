import Link from "next/link";
import { notFound } from "next/navigation";
import { cancelAction, markAction } from "@/app/actions";
import BookingConfirmed from "@/components/BookingConfirmed";
import Shell from "@/components/Shell";
import { Flash, param, StatusBadge, type SearchParams } from "@/components/ui";
import { canView, getAppointment } from "@/lib/appointments";
import { requireUser } from "@/lib/auth";
import { all } from "@/lib/db";
import { readNotice } from "@/lib/notice";
import { getNumberSetting } from "@/lib/settings";
import { formatDateTime, formatStamp, formatTime, minutesBetween, nowLocal } from "@/lib/time";
import { LIMITS } from "@/lib/validation";
import "./confirmed.css";

export default async function AppointmentDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SearchParams }) {
  const user = await requireUser();
  const { id } = await params;
  const sp = await searchParams;
  const a = getAppointment(Number(id));
  if (!a || !canView(user, a)) notFound();

  const events = all<{ id: number; event_type: string; details: string | null; created_at: string; actor_name: string | null }>(
    `SELECT e.*, u.full_name AS actor_name FROM appointment_events e LEFT JOIN users u ON u.id = e.actor_id
     WHERE e.appointment_id = ? ORDER BY e.id`,
    a.id,
  );
  const notice = await readNotice(param(sp, "notice"));
  const now = nowLocal();
  const cutoff = getNumberSetting("cancellation_cutoff_hours");
  const isFuture = a.start_at > now;
  const withinCutoff = minutesBetween(now, a.start_at) < cutoff * 60;
  const canChange = a.status === "booked" && isFuture && (user.role !== "client" || !withinCutoff);
  const canMark = a.status === "booked" && !isFuture && (user.role === "admin" || user.id === a.provider_id);

  return (
    <Shell user={user}>
      <div className="page-head">
        <div>
          <Link href="/appointments" className="small">
            ← Back to appointments
          </Link>
          <h1>
            {a.service_name} <StatusBadge status={a.status} />
          </h1>
          <p className="muted mono">{a.reference_code}</p>
        </div>
      </div>
      {notice?.values?.booked && a.status === "booked" ? <BookingConfirmed appointment={a} message={notice.message} /> : <Flash sp={sp} />}
      <div className="grid grid-2">
        <div className="card">
          <h2>Details</h2>
          <dl className="kv">
            <dt>Date and time</dt>
            <dd>
              {formatDateTime(a.start_at)} - {formatTime(a.end_at)}
            </dd>
            <dt>Duration</dt>
            <dd>{a.duration_minutes} minutes</dd>
            <dt>Provider</dt>
            <dd>
              {a.provider_name}
              <div className="muted small">{a.specialty}</div>
            </dd>
            <dt>Location</dt>
            <dd>{a.location ?? "-"}</dd>
            <dt>Client</dt>
            <dd>
              {a.client_name}
              <div className="muted small">{a.client_email}</div>
            </dd>
            <dt>Reason for visit</dt>
            <dd>{a.notes ?? "-"}</dd>
            {a.status === "cancelled" && (
              <>
                <dt>Cancellation reason</dt>
                <dd>{a.cancel_reason}</dd>
              </>
            )}
            <dt>Booked on</dt>
            <dd>{formatStamp(a.created_at)}</dd>
          </dl>
        </div>
        <div className="card">
          <h2>History</h2>
          <ul className="timeline">
            {events.map((e) => (
              <li key={e.id} className={`ev-${e.event_type}`}>
                <strong style={{ textTransform: "capitalize" }}>{e.event_type.replace("_", " ")}</strong>
                <div className="small">{e.details}</div>
                <div className="small muted">{formatStamp(e.created_at)}</div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {canChange && (
        <div className="grid grid-2">
          <div className="card">
            <h2>Reschedule</h2>
            <p className="muted small">Move this appointment to another free time with the same provider.</p>
            <Link href={`/appointments/${a.id}/reschedule`} className="btn btn-outline">
              Choose a new time
            </Link>
          </div>
          <div className="card">
            <h2>Cancel appointment</h2>
            <form action={cancelAction}>
              <input type="hidden" name="appointment_id" value={a.id} />
              <label htmlFor="reason">Reason</label>
              <textarea id="reason" name="reason" required maxLength={LIMITS.cancelReason} placeholder="Tell the other party why" />
              <button className="btn btn-danger" type="submit" style={{ marginTop: 10 }}>
                Cancel appointment
              </button>
            </form>
          </div>
        </div>
      )}
      {a.status === "booked" && isFuture && user.role === "client" && withinCutoff && (
        <div className="alert alert-info">
          This appointment starts in less than {cutoff} hour(s), so it can no longer be changed online. Please contact {a.provider_name}.
        </div>
      )}
      {canMark && (
        <div className="card">
          <h2>Close this appointment</h2>
          <p className="muted small">Record whether the client attended.</p>
          <div className="row">
            <form action={markAction}>
              <input type="hidden" name="appointment_id" value={a.id} />
              <input type="hidden" name="outcome" value="completed" />
              <button className="btn btn-green" type="submit">
                Mark completed
              </button>
            </form>
            <form action={markAction}>
              <input type="hidden" name="appointment_id" value={a.id} />
              <input type="hidden" name="outcome" value="no_show" />
              <button className="btn btn-outline" type="submit">
                Mark no-show
              </button>
            </form>
          </div>
        </div>
      )}
    </Shell>
  );
}
