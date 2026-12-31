import { BriefcaseBusiness, CalendarCheck2, CalendarClock, CalendarDays, CalendarOff, CircleAlert, CircleCheck, Coffee } from "lucide-react";
import Link from "next/link";
import LinkPending from "@/components/LinkPending";
import LiveRefresh from "@/components/LiveRefresh";
import OutcomeButton from "@/components/OutcomeButton";
import ScrollRow from "@/components/ScrollRow";
import SectionBoundary from "@/components/SectionBoundary";
import ServiceIcon, { serviceHue } from "@/components/ServiceIcon";
import Tally from "@/components/Tally";
import { StatusBadge } from "@/components/ui";
import VisitRow, { described } from "@/components/VisitRow";
import { countAfterToday } from "@/lib/appointments";
import { all } from "@/lib/db";
import { dayPlans, daySchedule, daysOff, hoursSummary, hoursText, nextAppointments, outcomeQueue, phases, providerFigures, weeklyHours, type DayPlan, type Phase } from "@/lib/provider-dashboard";
import { runReminders } from "@/lib/reminders";
import { addDays, dateParts, duration, formatDate, formatDateTime, formatDayMonth, formatTime, minutesBetween, nowLocal, shortTime } from "@/lib/time";
import type { AppointmentRow, Service, User } from "@/lib/types";
import "./dashboard.css";
import "./provider.css";

const order = (i: number) => ({ "--i": i }) as React.CSSProperties;

/** "day" is the date chosen in the seven-day view; anything outside it is ignored. */
export default function ProviderDashboard({ user, day }: { user: User; day: string }) {
  const now = nowLocal();
  return (
    <div className="dash staff-dash">
      <LiveRefresh />
      <section className="welcome rise">
        <div>
          <p className="welcome-date">{formatDate(now)}</p>
          <h1>
            Good day, <span className="tone">{user.full_name}</span>
          </h1>
          <SectionBoundary what="today's summary" loading={<p>Your schedule for today and the days ahead.</p>}>
            <Summary user={user} now={now} />
          </SectionBoundary>
        </div>
        <div className="welcome-actions">
          <Link href="/appointments" className="btn btn-large">
            <CalendarDays size={20} aria-hidden />
            My appointments
          </Link>
          <Link href="/provider/availability#days-off" className="btn btn-outline btn-large">
            Block a day
          </Link>
        </div>
      </section>
      <SectionBoundary what="the key figures" loading={<FiguresLoading />}>
        <Figures user={user} now={now} />
      </SectionBoundary>
      <div className="split">
        <SectionBoundary what="today's schedule" loading={<div className="bone bone-list" />}>
          <Today user={user} now={now} />
        </SectionBoundary>
        <SectionBoundary what="appointments waiting for an outcome" loading={<div className="bone bone-list" />}>
          <Outcomes user={user} now={now} />
        </SectionBoundary>
      </div>
      <SectionBoundary what="the next 7 days" loading={<div className="bone bone-list" />}>
        <Week user={user} now={now} day={day} />
      </SectionBoundary>
      <div className="half">
        <SectionBoundary what="your working hours" loading={<div className="bone" />}>
          <Hours user={user} now={now} />
        </SectionBoundary>
        <SectionBoundary what="your services" loading={<div className="bone" />}>
          <Services user={user} />
        </SectionBoundary>
      </div>
    </div>
  );
}

async function Summary({ user, now }: { user: User; now: string }) {
  const rows = daySchedule(user.id, now.slice(0, 10));
  const stage = phases(rows, now);
  const left = stage.filter((s) => s === "next" || s === "later").length;
  const next = rows[stage.indexOf("next")];
  return (
    <p>
      {stage.includes("now") && "You have an appointment in progress. "}
      {next ? `${left} appointment${left === 1 ? "" : "s"} left today. The next one starts at ${formatTime(next.start_at)}.` : "Nothing more is booked for today."}
    </p>
  );
}

async function Figures({ user, now }: { user: User; now: string }) {
  runReminders();
  const f = providerFigures(user.id, now);
  return (
    <ul className="tallies tallies-4" aria-label="Key figures">
      <Tally icon={CalendarCheck2} hue="lavender" value={f.today} label="Today" hint="Not counting cancelled" href="#today" i={1} />
      <Tally icon={CalendarClock} hue="periwinkle" value={f.upcoming} label="Upcoming" hint="Confirmed, not finished" href="/appointments?view=upcoming" i={2} />
      <Tally icon={CircleAlert} hue="peach" value={f.unclosed} label="Waiting for an outcome" hint="Finished, not marked yet" href="/appointments?view=history&status=booked" i={3} />
      <Tally icon={BriefcaseBusiness} hue="mint" value={f.offered} label={f.offered === 1 ? "Service offered" : "Services offered"} hint={f.offered + f.hidden === 0 ? "Add your first one" : f.hidden > 0 ? `${f.hidden} more hidden` : "Clients can book these"} href="/provider/services" i={4} />
    </ul>
  );
}

/** What a day looks like when it is not simply a working day. */
const closedText = (plan: DayPlan) => (plan.off ? `Day off${plan.off.reason ? `: ${plan.off.reason}` : ""}` : plan.hours.length === 0 ? "Not a working day" : null);

function NothingOn({ plan, today = false }: { plan: DayPlan; today?: boolean }) {
  const [Icon, hue, text] = plan.off
    ? [CalendarOff, "peach", `You blocked ${today ? "today" : "this day"}${plan.off.reason ? ` (${plan.off.reason})` : ""}. Clients cannot book it.`]
    : plan.hours.length === 0
      ? [Coffee, "periwinkle", `You have no working hours ${today ? "today" : "on this day"}, so clients cannot book it.`]
      : [CalendarDays, "lavender", `No appointments ${today ? "today" : "on this day"}. Your hours are ${hoursText(plan.hours)}.`];
  return (
    <div className="blank">
      <span className={`hue-disc hue-${hue}`}>
        <Icon size={22} aria-hidden />
      </span>
      <p>{text}</p>
    </div>
  );
}

async function Today({ user, now }: { user: User; now: string }) {
  const date = now.slice(0, 10);
  const rows = daySchedule(user.id, date);
  const stage = phases(rows, now);
  const [plan] = dayPlans(user.id, date, 1);
  const started = rows.filter((a) => a.start_at <= now).length;
  const line = (
    <li className="now-line">
      <time dateTime={now}>Now, {formatTime(now)}</time>
    </li>
  );
  return (
    <section id="today" className="card rise" style={order(5)} aria-labelledby="today-title">
      <div className="dash-head">
        <h2 id="today-title">Today&apos;s schedule</h2>
        <span className="day-hours">{closedText(plan) ?? plan.hours.map((h) => `${shortTime(h.start_time)} to ${shortTime(h.end_time)}`).join(", ")}</span>
      </div>
      {rows.length === 0 ? (
        <NothingOn plan={plan} today />
      ) : (
        <ol className="agenda">
          {rows.slice(0, started).map((a, i) => (
            <AgendaRow key={a.id} a={a} stage={stage[i]} now={now} />
          ))}
          {line}
          {rows.slice(started).map((a, i) => (
            <AgendaRow key={a.id} a={a} stage={stage[started + i]} now={now} strong={!stage.includes("now")} />
          ))}
        </ol>
      )}
    </section>
  );
}

function AgendaRow({ a, stage, now, strong = false }: { a: AppointmentRow; stage: Phase; now: string; strong?: boolean }) {
  const highlight = stage === "now" || (stage === "next" && strong);
  const note = stage === "now" ? `Ends in ${duration(minutesBetween(now, a.end_at))}` : stage === "next" ? `Starts in ${duration(minutesBetween(now, a.start_at))}` : null;
  return (
    <li className={`agenda-row ${serviceHue(described(a))} ${highlight ? "is-live" : ""} ${a.status === "cancelled" ? "is-off" : ""}`} aria-current={stage === "now" ? "true" : undefined}>
      <div className="agenda-time">
        <strong>{formatTime(a.start_at)}</strong>
        <span>{formatTime(a.end_at)}</span>
      </div>
      <span className="hue-disc">
        <ServiceIcon service={described(a)} size={20} />
      </span>
      <div className="agenda-what">
        <strong>{a.service_name}</strong>
        <span>
          {a.client_name}
          {highlight && a.location && ` · ${a.location}`}
        </span>
        {note && <span className="agenda-note">{note}</span>}
      </div>
      <div className="agenda-side">
        {stage === "waiting" ? (
          <span className="badge badge-no_show">Needs outcome</span>
        ) : stage === "now" ? (
          <span className="badge badge-live">In progress</span>
        ) : stage === "next" ? (
          <span className="badge badge-live">Next</span>
        ) : (
          <StatusBadge status={a.status} />
        )}
        <Link href={`/appointments/${a.id}`} className={`btn btn-small ${highlight ? "btn-light" : "btn-outline"}`} aria-label={`View ${a.service_name} for ${a.client_name}, ${formatTime(a.start_at)}`}>
          View
        </Link>
      </div>
    </li>
  );
}

async function Outcomes({ user, now }: { user: User; now: string }) {
  const rows = outcomeQueue(user.id, now);
  const { unclosed } = providerFigures(user.id, now);
  return (
    <section className="card rise" style={order(6)} aria-labelledby="outcomes">
      <div className="dash-head">
        <h2 id="outcomes">Waiting for an outcome</h2>
        {unclosed > 0 && <Link href="/appointments?view=history&status=booked">View all{unclosed > rows.length ? ` ${unclosed}` : ""}</Link>}
      </div>
      {rows.length === 0 ? (
        <div className="blank">
          <span className="hue-disc hue-mint">
            <CircleCheck size={22} aria-hidden />
          </span>
          <p>All caught up. Finished appointments show here until you record whether the client attended.</p>
        </div>
      ) : (
        <>
          <p className="meaning">Did the client attend? Longest waiting first.</p>
          <ul className="waits">
            {rows.map((a) => {
              const appointment = { id: a.id, client: a.client_name, service: a.service_name, when: formatDateTime(a.start_at), reference: a.reference_code, fromDashboard: true };
              return (
                <li key={a.id}>
                  <Link href={`/appointments/${a.id}`}>{a.client_name}</Link>
                  <span>{a.service_name}</span>
                  <span>
                    {a.start_at.startsWith(now.slice(0, 10)) ? "Today" : formatDayMonth(a.start_at)}, {formatTime(a.start_at)}
                  </span>
                  <div className="wait-actions">
                    <OutcomeButton outcome="completed" {...appointment} />
                    <OutcomeButton outcome="no_show" {...appointment} />
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}

async function Week({ user, now, day }: { user: User; now: string; day: string }) {
  const today = now.slice(0, 10);
  const plans = dayPlans(user.id, addDays(today, 1));
  const chosen = plans.find((p) => p.date === day);
  const rows = chosen ? daySchedule(user.id, chosen.date) : nextAppointments(user.id, now);
  const later = countAfterToday(user.id, today);
  return (
    <section id="week" className="card rise" style={order(7)} aria-labelledby="week-title">
      <div className="dash-head">
        <div>
          <h2 id="week-title">Next 7 days</h2>
          <p className="meaning">Choose a day to see its appointments.</p>
        </div>
        <Link href="/appointments?view=upcoming">View all</Link>
      </div>
      <ScrollRow label="days">
        <ul className="days">
          {plans.map((p) => (
            <Day key={p.date} plan={p} chosen={p === chosen} />
          ))}
        </ul>
      </ScrollRow>
      <div className="dash-head day-title" aria-live="polite">
        <h3>{chosen ? formatDate(chosen.date) : "Next appointments"}</h3>
        {chosen ? (
          <Link href="/dashboard" scroll={false}>
            Show next appointments
            <LinkPending />
          </Link>
        ) : (
          <span className="day-hours">{later} confirmed after today</span>
        )}
      </div>
      {chosen && rows.length > 0 && <p className="meaning">{closedText(chosen) ?? `Your hours: ${hoursText(chosen.hours)}`}</p>}
      {rows.length > 0 ? (
        <ul className="visits">
          {rows.map((a) => (
            <VisitRow key={a.id} user={user} a={a} />
          ))}
        </ul>
      ) : chosen ? (
        <NothingOn plan={chosen} />
      ) : (
        <div className="blank">
          <span className="hue-disc hue-periwinkle">
            <CalendarClock size={22} aria-hidden />
          </span>
          <p>Nothing is booked after today. New bookings will show here.</p>
        </div>
      )}
    </section>
  );
}

function Day({ plan, chosen }: { plan: DayPlan; chosen: boolean }) {
  const { weekday, day, month } = dateParts(plan.date);
  const [first, last] = [plan.hours[0], plan.hours.at(-1)];
  const state = plan.off ? "day-off" : plan.hours.length === 0 ? "day-closed" : plan.booked > 0 ? "day-busy" : "";
  return (
    <li>
      <Link href={chosen ? "/dashboard" : `/dashboard?day=${plan.date}`} scroll={false} className={`day ${state}`} aria-current={chosen ? "true" : undefined}>
        <span>{weekday}</span>
        <strong>
          {day}
          <span className="sr-only"> {month}</span>
        </strong>
        {plan.booked > 0 ? <em>{plan.booked} booked</em> : <em>{plan.off ? "Day off" : first ? "None yet" : "Closed"}</em>}
        <small>{plan.off ? (plan.booked > 0 ? "Day off" : plan.off.reason || "Blocked") : first && last ? `${shortTime(first.start_time)} to ${shortTime(last.end_time)}` : "No hours"}</small>
        <LinkPending />
      </Link>
    </li>
  );
}

async function Hours({ user, now }: { user: User; now: string }) {
  const lines = hoursSummary(weeklyHours(user.id));
  const [off] = daysOff(user.id, now);
  return (
    <section className="card rise" style={order(8)} aria-labelledby="hours">
      <div className="dash-head">
        <h2 id="hours">Working hours</h2>
        <Link href="/provider/availability">Edit hours</Link>
      </div>
      {lines.length === 0 ? (
        <div className="blank">
          <p>Clients can book you once you add your working hours.</p>
          <Link href="/provider/availability" className="btn">
            Add working hours
          </Link>
        </div>
      ) : (
        <dl className="hours">
          {lines.map((l) => (
            <div key={l.days}>
              <dt>{l.days}</dt>
              <dd>
                {l.hours.split(", ").map((h) => (
                  <span key={h}>{h}</span>
                ))}
              </dd>
            </div>
          ))}
          <div>
            <dt>Next day off</dt>
            <dd>{off ? `${formatDayMonth(off.off_date)}${off.reason ? `, ${off.reason}` : ""}` : "None planned"}</dd>
          </div>
        </dl>
      )}
    </section>
  );
}

const SERVICES_SHOWN = 4;

async function Services({ user }: { user: User }) {
  const services = all<Service>("SELECT * FROM services WHERE provider_id = ? ORDER BY is_active DESC, name LIMIT ?", user.id, SERVICES_SHOWN);
  return (
    <section className="card rise" style={order(9)} aria-labelledby="services">
      <div className="dash-head">
        <h2 id="services">My services</h2>
        <Link href="/provider/services">Manage services</Link>
      </div>
      {services.length === 0 ? (
        <div className="blank">
          <p>Clients can book you once you offer a service.</p>
          <Link href="/provider/services/new" className="btn">
            Add a service
          </Link>
        </div>
      ) : (
        <ul className="offers-short">
          {services.map((s) => {
            const look = { ...s, specialty: null };
            return (
              <li key={s.id} className={serviceHue(look)}>
                <span className="hue-disc">
                  <ServiceIcon service={look} size={20} />
                </span>
                <div>
                  <strong>{s.name}</strong>
                  <span>{s.duration_minutes} minutes</span>
                </div>
                <span className={`badge badge-${s.is_active ? "on" : "off"}`}>{s.is_active ? "Offered" : "Hidden"}</span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function FiguresLoading() {
  return (
    <div className="tallies tallies-4" role="status">
      <span className="sr-only">Loading the key figures</span>
      <span className="bone" />
      <span className="bone" />
      <span className="bone" />
      <span className="bone" />
    </div>
  );
}
