import Link from "next/link";
import ServiceIcon, { serviceHue } from "@/components/ServiceIcon";
import { DateTile, StatusBadge } from "@/components/ui";
import { canChange } from "@/lib/appointments";
import { formatDate, formatTime } from "@/lib/time";
import type { AppointmentRow, User } from "@/lib/types";

export const described = (a: AppointmentRow) => ({ name: a.service_name, specialty: a.specialty, description: null });

/** One appointment in a dashboard list, with the other person's name and the actions this user may take. */
export default function VisitRow({ user, a }: { user: User; a: AppointmentRow }) {
  const who = user.role === "client" ? a.provider_name : a.client_name;
  const name = user.role === "client" ? `${a.service_name}, ${formatDate(a.start_at)}` : `${a.service_name} for ${who}, ${formatDate(a.start_at)}`;
  return (
    <li className={`visit ${serviceHue(described(a))}`}>
      <DateTile date={a.start_at} />
      <div className="visit-what">
        <strong>
          <ServiceIcon service={described(a)} size={18} />
          {a.service_name}
        </strong>
        <span>{who}</span>
      </div>
      <div className="visit-time">
        <strong>{formatTime(a.start_at)}</strong>
        <span>to {formatTime(a.end_at)}</span>
      </div>
      <StatusBadge status={a.status} />
      <div className="visit-actions">
        {canChange(user, a) && (
          <Link href={`/appointments/${a.id}/reschedule`} className="btn btn-outline btn-small" aria-label={`Reschedule ${name}`}>
            Reschedule
          </Link>
        )}
        <Link href={`/appointments/${a.id}`} className="btn btn-outline btn-small" aria-label={`View ${name}`}>
          View
        </Link>
      </div>
    </li>
  );
}
