import { ArrowUpRight, Bell, BellRing, CalendarCheck, CalendarClock, CalendarPlus, CalendarX2, CircleCheck, Clock, MapPin, UserRound, type LucideIcon } from "lucide-react";
import Link from "next/link";
import LinkLabel from "@/components/LinkLabel";
import SectionBoundary from "@/components/SectionBoundary";
import ServiceIcon, { serviceHue } from "@/components/ServiceIcon";
import { DateTile, StatusBadge } from "@/components/ui";
import { canChange } from "@/lib/appointments";
import { clientOverview, latestNotes } from "@/lib/client-dashboard";
import { firstName } from "@/lib/initials";
import { runReminders } from "@/lib/reminders";
import { getNumberSetting } from "@/lib/settings";
import { formatDate, formatStamp, formatTime, hours, howSoon, todayLocal } from "@/lib/time";
import type { AppointmentRow, User } from "@/lib/types";
import "./dashboard.css";

const described = (a: AppointmentRow) => ({ name: a.service_name, specialty: a.specialty, description: null });

export default function ClientDashboard({ user }: { user: User }) {
  return (
    <div className="client-dash">
      <section className="welcome rise">
        <div>
          <p className="welcome-date">{formatDate(todayLocal())}</p>
          <h1>
            Hello, <span className="tone">{firstName(user.full_name)}</span>
          </h1>
          <p>Your appointments and updates, all in one place.</p>
        </div>
        <Link href="/book" className="btn btn-large">
          <CalendarPlus size={20} aria-hidden />
          <LinkLabel>Book appointment</LinkLabel>
        </Link>
      </section>
      <SectionBoundary what="your appointments" loading={<OverviewLoading />}>
        <Overview user={user} />
      </SectionBoundary>
      <SectionBoundary what="your notifications" loading={<div className="card bone bone-side" />}>
        <Notifications user={user} />
      </SectionBoundary>
    </div>
  );
}

async function Overview({ user }: { user: User }) {
  runReminders();
  const { next, later, upcoming, completed, cancelled } = clientOverview(user.id);
  return (
    <>
      <ul className="tallies" aria-label="Your appointments in numbers">
        <Tally icon={CalendarClock} hue="periwinkle" value={upcoming} label="Upcoming" href="/appointments?view=upcoming" i={1} />
        <Tally icon={CircleCheck} hue="mint" value={completed} label="Completed" href="/appointments?view=history&status=completed" i={2} />
        <Tally icon={CalendarX2} hue="peach" value={cancelled} label="Cancelled" href="/appointments?view=history&status=cancelled" i={3} />
      </ul>
      <div className="dash-main">
        {next ? <NextAppointment user={user} a={next} /> : <NothingBooked />}
        {next && (
          <section className="card later rise" style={{ "--i": 5 } as React.CSSProperties} aria-labelledby="later">
            <div className="dash-head">
              <h2 id="later">Upcoming appointments</h2>
              <Link href="/appointments">View all{upcoming > later.length + 1 ? ` ${upcoming}` : ""}</Link>
            </div>
            {later.length === 0 ? (
              <p className="quiet">Nothing else is booked after your next appointment.</p>
            ) : (
              <ul className="visits">
                {later.map((a) => (
                  <Visit key={a.id} user={user} a={a} />
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
    </>
  );
}

function Tally({ icon: Icon, hue, value, label, href, i }: { icon: LucideIcon; hue: string; value: number; label: string; href: string; i: number }) {
  return (
    <li className={`rise hue-${hue}`} style={{ "--i": i } as React.CSSProperties}>
      <Link href={href} className="tally">
        <span className="tally-icon">
          <Icon size={24} strokeWidth={1.75} aria-hidden />
        </span>
        <span className="tally-value">{value}</span> <span className="tally-label">{label}</span>
        <ArrowUpRight size={20} className="tally-arrow" aria-hidden />
      </Link>
    </li>
  );
}

function NextAppointment({ user, a }: { user: User; a: AppointmentRow }) {
  return (
    <section className="next rise" style={{ "--i": 4 } as React.CSSProperties} aria-labelledby="next">
      <div className="next-top">
        <p>Your next appointment</p>
        <span className="next-soon">{howSoon(a.start_at)}</span>
      </div>
      <div className="next-body">
        <DateTile date={a.start_at} />
        <div>
          <h2 id="next">{a.service_name}</h2>
          <ul className="next-facts">
            <li>
              <Clock size={18} aria-hidden />
              <strong>
                {formatTime(a.start_at)} to {formatTime(a.end_at)}
              </strong>
            </li>
            <li>
              <UserRound size={18} aria-hidden />
              {a.provider_name}
            </li>
            {a.location && (
              <li>
                <MapPin size={18} aria-hidden />
                {a.location}
              </li>
            )}
          </ul>
        </div>
      </div>
      <div className="next-foot">
        <Link href={`/appointments/${a.id}`} className="btn btn-light">
          View appointment
        </Link>
        {canChange(user, a) ? (
          <Link href={`/appointments/${a.id}/reschedule`} className="btn btn-ghost">
            Reschedule
          </Link>
        ) : (
          <p>Online changes close {hours(getNumberSetting("cancellation_cutoff_hours"))} before the start.</p>
        )}
        <span className="next-ref">
          <StatusBadge status={a.status} />
          <span className="mono">{a.reference_code}</span>
        </span>
      </div>
    </section>
  );
}

function NothingBooked() {
  return (
    <section className="blank blank-large rise" style={{ "--i": 4 } as React.CSSProperties}>
      <span className="hue-disc">
        <CalendarPlus size={26} aria-hidden />
      </span>
      <h2>Nothing booked yet</h2>
      <p>Choose a service, pick a free time and it will show here with everything you need for the day.</p>
      <Link href="/book" className="btn">
        <LinkLabel>Find a time</LinkLabel>
      </Link>
    </section>
  );
}

function Visit({ user, a }: { user: User; a: AppointmentRow }) {
  const name = `${a.service_name}, ${formatDate(a.start_at)}`;
  return (
    <li className={`visit ${serviceHue(described(a))}`}>
      <DateTile date={a.start_at} />
      <div className="visit-what">
        <strong>
          <ServiceIcon service={described(a)} size={18} />
          {a.service_name}
        </strong>
        <span>{a.provider_name}</span>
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

/** Icon and colour for each kind of notification the app sends. */
const NOTE_LOOKS: [RegExp, LucideIcon, string][] = [
  [/cancel/i, CalendarX2, "peach"],
  [/reminder/i, BellRing, "peach"],
  [/reschedul/i, CalendarClock, "periwinkle"],
  [/complete/i, CircleCheck, "mint"],
  [/book/i, CalendarCheck, "mint"],
];

async function Notifications({ user }: { user: User }) {
  const notes = latestNotes(user.id);
  return (
    <section className="card dash-side rise" style={{ "--i": 5 } as React.CSSProperties} aria-labelledby="notes">
      <div className="dash-head">
        <h2 id="notes">Notifications</h2>
        <Link href="/notifications">See all</Link>
      </div>
      {notes.length === 0 ? (
        <div className="blank">
          <span className="hue-disc">
            <Bell size={22} aria-hidden />
          </span>
          <p>Booking updates and reminders will show here.</p>
        </div>
      ) : (
        <ul className="notes">
          {notes.map((n) => {
            const [, Icon, hue] = NOTE_LOOKS.find(([words]) => words.test(n.title)) ?? [null, Bell, "lavender"];
            return (
              <li key={n.id} className={n.is_read ? "" : "is-new"}>
                <Link href={`/notifications?open=${n.id}#note-${n.id}`}>
                  <span className={`hue-disc hue-${hue}`}>
                    <Icon size={20} aria-hidden />
                  </span>
                  <span className="note-text">
                    <strong>
                      {n.title}
                      {!n.is_read && <span className="sr-only"> (unread)</span>}
                    </strong>
                    <span>{n.message}</span>
                    <time dateTime={`${n.created_at.replace(" ", "T")}Z`}>{formatStamp(n.created_at)}</time>
                  </span>
                  {!n.is_read && <span className="new-dot" aria-hidden />}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function OverviewLoading() {
  return (
    <>
      <div className="tallies" role="status">
        <span className="sr-only">Loading your appointments</span>
        <span className="bone" />
        <span className="bone" />
        <span className="bone" />
      </div>
      <div className="dash-main">
        <span className="bone bone-next" />
        <span className="bone bone-list" />
      </div>
    </>
  );
}
