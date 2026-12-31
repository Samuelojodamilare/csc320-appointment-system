import Link from "next/link";
import { bookAction } from "@/app/actions";
import Shell from "@/components/Shell";
import { Flash, param, type SearchParams } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { all, one } from "@/lib/db";
import { safeReturnPath } from "@/lib/return-path";
import { getNumberSetting } from "@/lib/settings";
import { getAvailableSlots } from "@/lib/slots";
import { addDays, formatDate, formatTime, isValidDate, isValidTime, todayLocal } from "@/lib/time";
import { LIMITS } from "@/lib/validation";

interface ServiceRow {
  id: number;
  name: string;
  description: string | null;
  duration_minutes: number;
  provider_id: number;
  provider_name: string;
  specialty: string | null;
  location: string | null;
}

const SERVICE_SQL = `
  SELECT s.id, s.name, s.description, s.duration_minutes, s.provider_id,
         u.full_name AS provider_name, pp.specialty, pp.location
  FROM services s JOIN users u ON u.id = s.provider_id
  LEFT JOIN provider_profiles pp ON pp.user_id = s.provider_id
  WHERE s.is_active = 1 AND u.is_active = 1`;

export default async function BookPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const wanted = [param(sp, "service") && `?service=${param(sp, "service")}`, param(sp, "date") && `&date=${param(sp, "date")}`, param(sp, "time") && `&time=${param(sp, "time")}`].join("");
  const user = await requireUser(["client"], safeReturnPath(`/book${wanted}`) ?? "/book");
  const serviceId = Number(param(sp, "service"));
  const today = todayLocal();
  const date = isValidDate(param(sp, "date")) ? param(sp, "date") : today;
  const service = serviceId ? one<ServiceRow>(`${SERVICE_SQL} AND s.id = ?`, serviceId) : undefined;

  if (!service) {
    const services = all<ServiceRow>(`${SERVICE_SQL} ORDER BY u.full_name, s.name`);
    return (
      <Shell user={user}>
        <div className="steps">
          <span className="step on">1. Choose a service</span>
          <span className="step">2. Pick a date and time</span>
          <span className="step">3. Confirm</span>
        </div>
        <h1>Book an appointment</h1>
        <p className="muted">Choose the service you need.</p>
        <Flash sp={sp} />
        <div className="grid grid-3" style={{ marginTop: 16 }}>
          {services.map((s) => (
            <div className="service-card" key={s.id}>
              <h3>{s.name}</h3>
              <div className="small">
                {s.provider_name} · <span className="muted">{s.specialty}</span>
              </div>
              <div className="small muted">{s.description}</div>
              <div className="small muted">
                {s.duration_minutes} minutes · {s.location}
              </div>
              <Link href={`/book?service=${s.id}&date=${today}`} className="btn btn-small" style={{ marginTop: 6 }}>
                Select
              </Link>
            </div>
          ))}
        </div>
      </Shell>
    );
  }

  const { slots, reason } = getAvailableSlots({ providerId: service.provider_id, durationMinutes: service.duration_minutes, date, clientId: user.id });
  const wantedTime = isValidTime(param(sp, "time")) ? param(sp, "time") : "";
  const horizon = getNumberSetting("booking_horizon_days");
  const chips = Array.from({ length: 10 }, (_, i) => addDays(today, i));

  return (
    <Shell user={user}>
      <div className="steps">
        <span className="step">1. Choose a service</span>
        <span className="step on">2. Pick a date and time</span>
        <span className="step">3. Confirm</span>
      </div>
      <div className="page-head">
        <div>
          <h1>{service.name}</h1>
          <p className="muted">
            With {service.provider_name} ({service.specialty}) · {service.duration_minutes} minutes · {service.location}
          </p>
        </div>
        <Link href="/book" className="btn btn-outline btn-small">
          Change service
        </Link>
      </div>
      <Flash sp={sp} />
      <div className="card">
        <h2>Pick a date</h2>
        <div className="date-chips">
          {chips.map((d) => (
            <Link key={d} href={`/book?service=${service.id}&date=${d}`} className={`chip ${d === date ? "active" : ""}`}>
              {formatDate(d).split(",")[0]}
              <br />
              <strong>{d.slice(8)}</strong>
            </Link>
          ))}
        </div>
        <form method="get" className="inline-form" style={{ marginTop: 10 }}>
          <input type="hidden" name="service" value={service.id} />
          <div>
            <label htmlFor="date">Or choose another date</label>
            <input id="date" type="date" name="date" defaultValue={date} min={today} max={addDays(today, horizon)} />
          </div>
          <button className="btn btn-outline" type="submit">
            Show times
          </button>
        </form>
      </div>
      <div className="card">
        <h2>Free times on {formatDate(date)}</h2>
        {wantedTime && slots.length > 0 && !slots.includes(wantedTime) && (
          <div className="alert alert-info" role="status">
            {formatTime(wantedTime)} is no longer free. Please choose another time.
          </div>
        )}
        {slots.length === 0 ? (
          <div className="alert alert-info">{reason}</div>
        ) : (
          <form action={bookAction}>
            <input type="hidden" name="service_id" value={service.id} />
            <input type="hidden" name="date" value={date} />
            <div className="slots">
              {slots.map((t) => (
                <label className="slot" key={t}>
                  <input type="radio" name="time" value={t} required defaultChecked={t === wantedTime} />
                  <span>{formatTime(t)}</span>
                </label>
              ))}
            </div>
            <label htmlFor="notes">Reason for the visit (optional)</label>
            <textarea id="notes" name="notes" maxLength={LIMITS.note} placeholder="Anything the provider should know before you arrive" />
            <button className="btn" type="submit" style={{ marginTop: 14 }}>
              Confirm booking
            </button>
          </form>
        )}
      </div>
    </Shell>
  );
}
