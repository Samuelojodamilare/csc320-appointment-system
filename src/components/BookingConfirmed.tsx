import Link from "next/link";
import { DateTile } from "@/components/ui";
import { formatTime } from "@/lib/time";
import type { AppointmentRow } from "@/lib/types";

/** Shown once, straight after a booking is saved. */
export default function BookingConfirmed({ appointment: a, message }: { appointment: AppointmentRow; message: string }) {
  return (
    <section className="confirmed" aria-labelledby="confirmed-title">
      <div className="confirmed-text">
        <svg className="tick" viewBox="0 0 52 52" width="64" height="64" aria-hidden>
          <circle cx="26" cy="26" r="24" />
          <path d="M15 27l8 8 15-17" pathLength={1} />
        </svg>
        <div role="status">
          <h2 id="confirmed-title">You&apos;re all set.</h2>
          <p>{message}</p>
        </div>
        <div className="row">
          <Link href="/appointments" className="btn btn-light">
            My appointments
          </Link>
          <Link href="/book" className="btn btn-ghost">
            Book another
          </Link>
        </div>
      </div>
      <div className="confirmed-card">
        <DateTile date={a.start_at.slice(0, 10)} />
        <div>
          <strong>
            {formatTime(a.start_at)} to {formatTime(a.end_at)}
          </strong>
          <p>
            {a.service_name} with {a.provider_name}
          </p>
          {a.location && <p>{a.location}</p>}
        </div>
        <p className="confirmed-ref">
          Reference <strong>{a.reference_code}</strong>
        </p>
      </div>
    </section>
  );
}
