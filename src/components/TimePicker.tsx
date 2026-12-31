"use client";

import { ArrowRight, Briefcase, CalendarDays, Clock, Hourglass, LoaderCircle, MapPin, Moon, Sun, Sunrise, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { PendingLinks } from "@/components/LinkPending";

export interface TimeGroup {
  name: string;
  times: { value: string; label: string }[];
}

/**
 * Free times for one day, next to a summary that follows the client's choice.
 * It is an ordinary form that opens the review step, so it also works without
 * JavaScript. No time is selected until the client picks one.
 */
export default function TimePicker({ service, date, dateLabel, groups, reason, zone, draft, changeHref, children }: {
  service: { id: number; name: string; provider: string; minutes: number; location: string | null };
  date: string;
  dateLabel: string;
  groups: TimeGroup[];
  reason: string | null;
  zone: string;
  draft: string;
  changeHref: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [loading, startLoading] = useTransition();
  const [choice, setChoice] = useState({ date, time: "" });
  // While another day loads, the times on screen belong to the old day, so they cannot be used.
  const [pendingDays, setPendingDays] = useState(0);
  const report = useCallback((change: 1 | -1) => setPendingDays((n) => n + change), []);
  const dayLoading = pendingDays > 0;
  const times = useRef<HTMLDivElement>(null);
  const shownDate = useRef(date);

  const all = groups.flatMap((g) => g.times);
  const chosen = choice.date === date ? all.find((t) => t.value === choice.time) : undefined;

  // On a phone the times sit below the calendar: bring them into view after choosing a day.
  useEffect(() => {
    if (shownDate.current === date) return;
    shownDate.current = date;
    if (times.current && times.current.getBoundingClientRect().top > innerHeight - 160) times.current.scrollIntoView({ block: "center" });
  }, [date]);

  function review(e: React.FormEvent) {
    if (!chosen) return;
    e.preventDefault();
    if (dayLoading) return;
    startLoading(() => router.push(`/book?service=${service.id}&date=${date}&time=${chosen.value}${draft && `&draft=${draft}`}`));
  }

  return (
    <form action="/book" method="get" className="booking-layout" onSubmit={review}>
      <input type="hidden" name="service" value={service.id} />
      <input type="hidden" name="date" value={date} />
      {draft && <input type="hidden" name="draft" value={draft} />}
      <div className="panel panel-lavender picker">
        <PendingLinks value={report}>{children}</PendingLinks>
        <div className="times" ref={times} aria-busy={dayLoading}>
          <h2 aria-live="polite">
            {dateLabel}
            <span>{dayLoading ? "Loading times…" : all.length > 0 ? `${all.length} free, ${zone} time` : "No free times"}</span>
          </h2>
          {all.length === 0 ? (
            <p className="times-none">{reason}</p>
          ) : (
            <div className="time-groups" key={date}>
              {groups.map((g) => (
                <fieldset key={g.name} disabled={dayLoading}>
                  <legend>
                    <PartIcon name={g.name} />
                    {g.name}
                  </legend>
                  <div className="time-options">
                    {g.times.map((t) => (
                      <label className="slot" key={t.value}>
                        <input type="radio" name="time" value={t.value} required checked={chosen?.value === t.value} onChange={() => setChoice({ date, time: t.value })} />
                        <span>{t.label}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              ))}
            </div>
          )}
        </div>
      </div>
      <aside className="panel summary" aria-labelledby="summary-title">
        <h2 id="summary-title">Your appointment</h2>
        <div className="summary-card">
          <dl className="summary-list">
            <Row icon={<Briefcase size={18} aria-hidden />} name="Service">
              {service.name}
              <Link href={changeHref} className="change">
                Change<span className="sr-only"> service</span>
              </Link>
            </Row>
            <Row icon={<UserRound size={18} aria-hidden />} name="Provider">
              {service.provider}
            </Row>
            {service.location && (
              <Row icon={<MapPin size={18} aria-hidden />} name="Place">
                {service.location}
              </Row>
            )}
            <Row icon={<Hourglass size={18} aria-hidden />} name="Length">
              {service.minutes} minutes
            </Row>
            <Row icon={<CalendarDays size={18} aria-hidden />} name="Day">
              <span className="swap" key={date}>
                {dateLabel}
              </span>
            </Row>
            <Row icon={<Clock size={18} aria-hidden />} name="Time">
              <span aria-live="polite">
                <span className={chosen ? "swap" : "muted"} key={chosen?.value}>
                  {chosen ? chosen.label : "Not chosen yet"}
                </span>
              </span>
            </Row>
          </dl>
          {all.length > 0 ? (
            <button type="submit" className="btn btn-large btn-block" disabled={loading || dayLoading} aria-busy={loading}>
              Review booking
              {loading ? <LoaderCircle size={18} className="spinner" aria-hidden /> : <ArrowRight size={18} className="arrow" aria-hidden />}
            </button>
          ) : (
            <p className="summary-hint">Choose another day to see free times.</p>
          )}
        </div>
      </aside>
    </form>
  );
}

/** Marks the part of the day; the name beside it carries the meaning. */
function PartIcon({ name }: { name: string }) {
  if (name === "Morning") return <Sunrise size={18} className="hue-peach" aria-hidden />;
  if (name === "Afternoon") return <Sun size={18} className="hue-periwinkle" aria-hidden />;
  return <Moon size={18} aria-hidden />;
}

function Row({ icon, name, children }: { icon: React.ReactNode; name: string; children: React.ReactNode }) {
  return (
    <div>
      <dt>
        {icon}
        {name}
      </dt>
      <dd>{children}</dd>
    </div>
  );
}
