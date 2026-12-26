import Link from "next/link";
import { notFound } from "next/navigation";
import { rescheduleAction } from "@/app/actions";
import Shell from "@/components/Shell";
import { Flash, param, type SearchParams } from "@/components/ui";
import { canView, getAppointment } from "@/lib/appointments";
import { requireUser } from "@/lib/auth";
import { getAvailableSlots } from "@/lib/slots";
import { addDays, formatDate, formatDateTime, formatTime, isValidDate, todayLocal } from "@/lib/time";

export default async function ReschedulePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SearchParams }) {
  const user = await requireUser();
  const { id } = await params;
  const sp = await searchParams;
  const a = getAppointment(Number(id));
  if (!a || !canView(user, a)) notFound();
  const today = todayLocal();
  const date = isValidDate(param(sp, "date")) ? param(sp, "date") : a.start_at.slice(0, 10) >= today ? a.start_at.slice(0, 10) : today;
  const result = getAvailableSlots({
    providerId: a.provider_id,
    durationMinutes: a.duration_minutes,
    date,
    clientId: a.client_id,
    excludeAppointmentId: a.id,
  });
  // Leave out the appointment's current time.
  const slots = result.slots.filter((t) => `${date}T${t}` !== a.start_at);
  const reason = result.reason ?? (slots.length === 0 ? "There are no other free times on this day. Try another date." : null);
  const chips = Array.from({ length: 10 }, (_, i) => addDays(today, i));
  return (
    <Shell user={user}>
      <Link href={`/appointments/${a.id}`} className="small">
        ← Back to appointment
      </Link>
      <h1>Reschedule {a.reference_code}</h1>
      <p className="muted">
        Currently {formatDateTime(a.start_at)} with {a.provider_name} ({a.service_name}).
      </p>
      <Flash sp={sp} />
      <div className="card">
        <h2>Pick a new date</h2>
        <div className="date-chips">
          {chips.map((d) => (
            <Link key={d} href={`/appointments/${a.id}/reschedule?date=${d}`} className={`chip ${d === date ? "active" : ""}`}>
              {formatDate(d).split(",")[0]}
              <br />
              <strong>{d.slice(8)}</strong>
            </Link>
          ))}
        </div>
      </div>
      <div className="card">
        <h2>Free times on {formatDate(date)}</h2>
        {slots.length === 0 ? (
          <div className="alert alert-info">{reason}</div>
        ) : (
          <form action={rescheduleAction}>
            <input type="hidden" name="appointment_id" value={a.id} />
            <input type="hidden" name="date" value={date} />
            <div className="slots">
              {slots.map((t, i) => (
                <label className="slot" key={t}>
                  <input type="radio" name="time" value={t} required defaultChecked={i === 0} />
                  <span>{formatTime(t)}</span>
                </label>
              ))}
            </div>
            <button className="btn" type="submit">
              Move to this time
            </button>
          </form>
        )}
      </div>
    </Shell>
  );
}
