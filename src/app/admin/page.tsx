import { ArrowRight, CalendarCheck2, CalendarClock, CalendarDays, CalendarRange, CircleCheck, CircleAlert, UserRound, UsersRound, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { runRemindersAction } from "@/app/actions";
import SectionBoundary from "@/components/SectionBoundary";
import ServiceIcon, { serviceHue } from "@/components/ServiceIcon";
import Shell from "@/components/Shell";
import SubmitButton from "@/components/SubmitButton";
import Tally from "@/components/Tally";
import { Flash, StatusBadge, type SearchParams } from "@/components/ui";
import { adminFigures, recentBookings } from "@/lib/admin-dashboard";
import { canChange } from "@/lib/appointments";
import { requireUser } from "@/lib/auth";
import { runReminders } from "@/lib/reminders";
import { getSettings } from "@/lib/settings";
import { formatDate, formatTime, todayLocal } from "@/lib/time";
import type { AppointmentRow, User } from "@/lib/types";
import { ProviderChart, StatusChart } from "./AdminCharts";
import "../dashboard/dashboard.css";
import "./admin.css";

export default async function AdminHome({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser(["admin"]);
  const sp = await searchParams;
  return (
    <Shell user={user}>
      <Flash sp={sp} />
      <div className="dash staff-dash admin-dash">
        <section className="welcome rise">
          <div>
            <p className="welcome-date">{formatDate(todayLocal())}</p>
            <h1>
              Admin <span className="tone">overview</span>
            </h1>
            <p>Appointments, people and providers at {getSettings().organisation_name}.</p>
          </div>
          <div className="welcome-actions">
            <Link href="/appointments?view=all" className="btn btn-large">
              <CalendarDays size={20} aria-hidden />
              All appointments
            </Link>
            <form action={runRemindersAction}>
              <SubmitButton className="btn btn-outline btn-large">Run reminders now</SubmitButton>
            </form>
          </div>
        </section>
        <SectionBoundary what="the key figures" loading={<FiguresLoading />}>
          <Figures />
        </SectionBoundary>
        <div className="charts">
          <SectionBoundary what="appointments by status" loading={<div className="bone bone-chart" />}>
            <StatusChart />
          </SectionBoundary>
          <SectionBoundary what="appointments by provider" loading={<div className="bone bone-chart" />}>
            <ProviderChart />
          </SectionBoundary>
        </div>
        <SectionBoundary what="recent bookings" loading={<div className="bone bone-chart" />}>
          <Recent user={user} />
        </SectionBoundary>
      </div>
    </Shell>
  );
}

const accounts = (all: number, off: number) => (all === 0 ? "No accounts yet" : off === 0 ? "All accounts active" : `Includes ${off} deactivated`);

async function Figures() {
  runReminders();
  const f = adminFigures();
  return (
    <>
      <ul className="tallies tallies-4" aria-label="Key figures">
        <Tally icon={UsersRound} hue="peach" value={f.clients} label={f.clients === 1 ? "Client" : "Clients"} hint={accounts(f.clients, f.clientsOff)} href="/admin/users" i={1} />
        <Tally icon={UserRound} hue="mint" value={f.providers} label={f.providers === 1 ? "Provider" : "Providers"} hint={accounts(f.providers, f.providersOff)} href="/admin/users" i={2} />
        <Tally icon={CalendarCheck2} hue="lavender" value={f.today} label="Appointments today" hint="Not counting cancelled" i={3} />
        <Tally icon={CalendarRange} hue="periwinkle" value={f.total} label="Total appointments" hint="All dates and statuses" href="/appointments?view=all" i={4} />
      </ul>
      <ul className="watch rise" style={{ "--i": 4 } as React.CSSProperties} aria-label="Work in progress">
        <Watch icon={CalendarClock} hue="periwinkle" href="/appointments?view=upcoming" value={f.upcoming} label="upcoming" detail="Confirmed and not finished yet" />
        {f.unclosed > 0 ? (
          <Watch icon={CircleAlert} hue="peach" href="/appointments?view=history&status=booked" value={f.unclosed} label="waiting for an outcome" detail="Finished, but not marked completed or no-show" />
        ) : (
          <Watch icon={CircleCheck} hue="mint" value={0} label="waiting for an outcome" detail="Every finished appointment is closed" />
        )}
      </ul>
    </>
  );
}

function Watch({ icon: Icon, hue, value, label, detail, href }: { icon: LucideIcon; hue: string; value: number; label: string; detail: string; href?: string }) {
  const content = (
    <>
      <span className="hue-disc">
        <Icon size={20} aria-hidden />
      </span>
      <span>
        <strong>
          {value} {label}
        </strong>
        <span>{detail}</span>
      </span>
      {href && <ArrowRight size={18} className="arrow" aria-hidden />}
    </>
  );
  return <li className={`hue-${hue}`}>{href ? <Link href={href}>{content}</Link> : <div>{content}</div>}</li>;
}

async function Recent({ user }: { user: User }) {
  const rows = recentBookings();
  return (
    <section className="card recent rise" style={{ "--i": 7 } as React.CSSProperties} aria-labelledby="recent">
      <div className="dash-head">
        <div>
          <h2 id="recent">Recent bookings</h2>
          <p className="meaning">The newest bookings first, whatever date they are for.</p>
        </div>
        {rows.length > 0 && <Link href="/appointments?view=all">View all</Link>}
      </div>
      {rows.length === 0 ? (
        <div className="blank">
          <span className="hue-disc">
            <CalendarDays size={22} aria-hidden />
          </span>
          <p>New bookings will show here as clients make them.</p>
        </div>
      ) : (
        <table role="table" aria-labelledby="recent">
          <thead role="rowgroup">
            <tr role="row">
              {["Service", "Client", "Provider", "Date and time", "Status", "Actions"].map((h) => (
                <th key={h} role="columnheader">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody role="rowgroup">
            {rows.map((a) => (
              <RecentRow key={a.id} user={user} a={a} />
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

function RecentRow({ user, a }: { user: User; a: AppointmentRow }) {
  const service = { name: a.service_name, specialty: a.specialty, description: null };
  const name = `${a.service_name} for ${a.client_name}, ${formatDate(a.start_at)}`;
  return (
    <tr role="row" className={serviceHue(service)}>
      <td role="cell" className="cell-service">
        <span className="service">
          <span className="hue-disc">
            <ServiceIcon service={service} size={20} />
          </span>
          <span>
            <strong>{a.service_name}</strong>
            <span className="mono">{a.reference_code}</span>
          </span>
        </span>
      </td>
      <td role="cell" data-label="Client">
        {a.client_name}
      </td>
      <td role="cell" data-label="Provider">
        {a.provider_name}
      </td>
      <td role="cell" data-label="When" className="cell-when">
        <strong>{formatDate(a.start_at)}</strong>
        <span>
          {formatTime(a.start_at)} to {formatTime(a.end_at)}
        </span>
      </td>
      <td role="cell" className="cell-status">
        <StatusBadge status={a.status} />
      </td>
      <td role="cell" className="cell-actions">
        <span>
          {canChange(user, a) && (
            <Link href={`/appointments/${a.id}/reschedule`} className="btn btn-outline btn-small" aria-label={`Reschedule ${name}`}>
              Reschedule
            </Link>
          )}
          <Link href={`/appointments/${a.id}`} className="btn btn-outline btn-small" aria-label={`View ${name}`}>
            View
          </Link>
        </span>
      </td>
    </tr>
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
