import { CalendarCheck2, CalendarOff, Plus, X } from "lucide-react";
import Link from "next/link";
import { addAvailabilityAction, addTimeOffAction, deleteAvailabilityAction, deleteTimeOffAction } from "@/app/actions";
import ConfirmClosing from "@/components/ConfirmClosing";
import SectionBoundary from "@/components/SectionBoundary";
import Shell from "@/components/Shell";
import SubmitButton from "@/components/SubmitButton";
import { Flash, param, typedValues, type SearchParams } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { bookedOn, bookedWithin, findHours } from "@/lib/availability";
import { daysOff, weeklyHours, type HoursWindow } from "@/lib/provider-dashboard";
import { DAY_NAMES, duration, formatDate, formatDateTime, formatTime, isValidDate, minutesBetween, todayLocal } from "@/lib/time";
import type { AppointmentRow } from "@/lib/types";
import { LIMITS } from "@/lib/validation";
import "../provider-pages.css";

const PAGE = "/provider/availability";
const WEEK = [1, 2, 3, 4, 5, 6, 0];

export default async function AvailabilityPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser(["provider"]);
  const sp = await searchParams;
  const typed = await typedValues(sp);
  return (
    <Shell user={user}>
      <div className="page-head">
        <div>
          <h1>Availability</h1>
          <p className="muted">Clients can only book inside these hours. Free times update straight away.</p>
        </div>
      </div>
      <Flash sp={sp} />
      <div className="work-grid">
        <section className="card" aria-labelledby="weekly">
          <h2 id="weekly">Weekly working hours</h2>
          <p className="muted">Add more than one set of hours to a day to leave a break between them.</p>
          <SectionBoundary what="your working hours" loading={<div className="bone" role="status" aria-label="Loading your working hours" />}>
            <WeeklyHours providerId={user.id} />
          </SectionBoundary>
          <form action={addAvailabilityAction} className="add-form">
            <h3>Add hours</h3>
            <div className="fields">
              <div>
                <label htmlFor="day_of_week">Day</label>
                <select id="day_of_week" name="day_of_week" defaultValue={typed.day_of_week ?? "1"}>
                  {WEEK.map((d) => (
                    <option key={d} value={d}>
                      {DAY_NAMES[d]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="start_time">From</label>
                <input id="start_time" name="start_time" type="time" defaultValue={typed.start_time ?? "09:00"} required />
              </div>
              <div>
                <label htmlFor="end_time">To</label>
                <input id="end_time" name="end_time" type="time" defaultValue={typed.end_time ?? "13:00"} required />
              </div>
              <SubmitButton>
                <Plus size={18} aria-hidden />
                Add hours
              </SubmitButton>
            </div>
          </form>
        </section>
        <section id="days-off" className="card" aria-labelledby="off">
          <h2 id="off">Days off</h2>
          <p className="muted">Blocking a day stops new bookings. It never cancels appointments you already have.</p>
          <form action={addTimeOffAction} className="add-form add-form-first">
            <h3>Block a day</h3>
            <div className="fields">
              <div>
                <label htmlFor="off_date">Date</label>
                <input id="off_date" name="off_date" type="date" min={todayLocal()} defaultValue={typed.off_date} required />
              </div>
              <div className="wide">
                <label htmlFor="reason">Reason (optional)</label>
                <input id="reason" name="reason" maxLength={LIMITS.dayOffReason} defaultValue={typed.reason} placeholder="e.g. Conference" />
              </div>
              <SubmitButton>
                <CalendarOff size={18} aria-hidden />
                Block day
              </SubmitButton>
            </div>
          </form>
          <SectionBoundary what="your days off" loading={<div className="bone" role="status" aria-label="Loading your days off" />}>
            <DaysOff providerId={user.id} />
          </SectionBoundary>
        </section>
      </div>
      <Question key={param(sp, "notice")} providerId={user.id} typed={typed} />
    </Shell>
  );
}

/** Asked when the day or hours to close still have confirmed appointments. */
function Question({ providerId, typed }: { providerId: number; typed: Record<string, string> }) {
  const list = (rows: AppointmentRow[]) => rows.map((a) => ({ id: a.id, when: `${formatDateTime(a.start_at)} to ${formatTime(a.end_at)}`, client: a.client_name, service: a.service_name }));
  if (typed.confirm === "day" && isValidDate(typed.off_date)) {
    const booked = list(bookedOn(providerId, typed.off_date));
    if (booked.length === 0) return null;
    return <ConfirmClosing action={addTimeOffAction} title={`Block ${formatDate(typed.off_date)}?`} where="on this day" confirmLabel="Block day" fields={{ off_date: typed.off_date, reason: typed.reason }} appointments={booked} back={PAGE} />;
  }
  const hours = typed.confirm === "hours" ? findHours(providerId, Number(typed.id)) : undefined;
  const booked = hours ? list(bookedWithin(providerId, hours)) : [];
  if (!hours || booked.length === 0) return null;
  const title = `Remove ${DAY_NAMES[hours.day_of_week]}, ${formatTime(hours.start_time)} to ${formatTime(hours.end_time)}?`;
  return <ConfirmClosing action={deleteAvailabilityAction} title={title} where="in these weekly hours" confirmLabel="Remove hours" fields={{ id: String(hours.id) }} appointments={booked} back={PAGE} />;
}

async function WeeklyHours({ providerId }: { providerId: number }) {
  const hours = weeklyHours(providerId);
  return (
    <>
      {hours.length === 0 && <p className="alert alert-info">You have no working hours yet, so clients cannot book you. Add your first hours below.</p>}
      <ul className="week-hours">
        {WEEK.map((d) => {
          const windows = hours.filter((h) => h.day_of_week === d);
          return (
            <li key={d} className={windows.length === 0 ? "is-closed" : ""}>
              <strong>{DAY_NAMES[d]}</strong>
              {windows.length === 0 ? <span className="muted">Not working</span> : <Windows day={DAY_NAMES[d]} windows={windows} />}
            </li>
          );
        })}
      </ul>
    </>
  );
}

function Windows({ day, windows }: { day: string; windows: HoursWindow[] }) {
  return (
    <div className="windows">
      {windows.map((w, i) => {
        const gap = i > 0 ? minutesBetween(`2000-01-01T${windows[i - 1].end_time}`, `2000-01-01T${w.start_time}`) : 0;
        return (
          <div key={w.id} className="window-row">
            {gap > 0 && <span className="break">Break of {duration(gap)}</span>}
            <form action={deleteAvailabilityAction} className="window">
              <input type="hidden" name="id" value={w.id} />
              <span>
                {formatTime(w.start_time)} to {formatTime(w.end_time)}
              </span>
              <button type="submit" aria-label={`Remove ${day}, ${formatTime(w.start_time)} to ${formatTime(w.end_time)}`}>
                <X size={16} aria-hidden />
              </button>
            </form>
          </div>
        );
      })}
    </div>
  );
}

async function DaysOff({ providerId }: { providerId: number }) {
  const days = daysOff(providerId);
  if (days.length === 0) {
    return (
      <div className="empty-note">
        <span className="hue-disc hue-peach">
          <CalendarCheck2 size={22} aria-hidden />
        </span>
        <p>No days off planned. Days you block will be listed here.</p>
      </div>
    );
  }
  return (
    <ul className="off-days">
      {days.map((d) => (
        <li key={d.id}>
          <div className="off-day">
            <div>
              <strong>{formatDate(d.off_date)}</strong>
              <span>{d.reason || "No reason given"}</span>
            </div>
            <form action={deleteTimeOffAction}>
              <input type="hidden" name="id" value={d.id} />
              <SubmitButton className="btn btn-outline btn-small">
                Reopen<span className="sr-only"> {formatDate(d.off_date)}</span>
              </SubmitButton>
            </form>
          </div>
          {d.booked.length > 0 && (
            <div className="still-booked">
              <p>
                <strong>
                  {d.booked.length} confirmed appointment{d.booked.length === 1 ? "" : "s"} still booked.
                </strong>{" "}
                Reschedule or cancel {d.booked.length === 1 ? "it" : "each one"} if you will be away.
              </p>
              <ul>
                {d.booked.map((a) => (
                  <li key={a.id}>
                    <Link href={`/appointments/${a.id}`}>
                      {formatTime(a.start_at)}, {a.client_name}
                    </Link>
                    <span>{a.service_name}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
