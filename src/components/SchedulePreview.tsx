"use client";

import { Clock, MapPin, UserRound } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { Legend, WEEKDAYS } from "@/components/calendar";
import LinkLabel from "@/components/LinkLabel";

export interface PreviewService {
  id: number;
  name: string;
  provider: string;
  minutes: number;
  location: string | null;
  days: { date: string; slots: string[] }[];
}

export interface PreviewDate {
  date: string;
  weekday: string;
  day: string;
  month: string;
  label: string;
}

const STRIP_DAYS = 4;
const FIRST_TIMES = 6;

/**
 * Working preview of live availability: the calendar and the booking card share
 * one choice of service, day and time. No time is chosen until the visitor picks
 * one. Labels are formatted on the server so both sides always match.
 */
export default function SchedulePreview({ services, dates, timeLabels, today, soonestId, period, children }: {
  services: PreviewService[];
  dates: PreviewDate[]; // whole weeks, starting on a Monday
  timeLabels: Record<string, string>;
  today: string;
  soonestId: number;
  period: string;
  children: React.ReactNode;
}) {
  const [serviceId, setServiceId] = useState(soonestId);
  const [date, setDate] = useState(services.find((s) => s.id === soonestId)?.days[0]?.date ?? "");
  const [time, setTime] = useState("");
  const [showAll, setShowAll] = useState(false);
  const card = useRef<HTMLDivElement>(null);

  const service = services.find((s) => s.id === serviceId)!;
  const openDays = new Map(service.days.map((d) => [d.date, d.slots]));
  const info = new Map(dates.map((d) => [d.date, d]));
  const slots = openDays.get(date) ?? [];
  const shown = showAll ? slots : slots.slice(0, FIRST_TIMES);
  const strip = service.days.slice(0, STRIP_DAYS);
  if (date && !strip.some((d) => d.date === date)) strip.splice(-1, 1, { date, slots });
  const isSoonest = serviceId === soonestId && date === services.find((s) => s.id === soonestId)?.days[0]?.date;

  function chooseDay(next: string) {
    setDate(next);
    setTime("");
    setShowAll(false);
  }
  function chooseService(id: number) {
    setServiceId(id);
    chooseDay(services.find((s) => s.id === id)?.days[0]?.date ?? "");
  }
  function chooseFromCalendar(next: string) {
    chooseDay(next);
    // On small screens the card sits above the calendar, so bring it back into view.
    if (card.current && card.current.getBoundingClientRect().bottom < 200) card.current.scrollIntoView({ block: "start" });
  }

  return (
    <div className="preview">
      <section className="panel panel-strong rise" style={{ "--i": 4 } as React.CSSProperties} aria-labelledby="preview-title">
        <h2 id="preview-title">Find your time</h2>
        <div className="booking-card" ref={card}>
          <label htmlFor="preview-service">Service</label>
          <select id="preview-service" value={serviceId} onChange={(e) => chooseService(Number(e.target.value))}>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <ul className="booking-facts">
            <li>
              <UserRound size={16} aria-hidden />
              {service.provider}
            </li>
            <li>
              <Clock size={16} aria-hidden />
              {service.minutes} minutes
            </li>
            {service.location && (
              <li>
                <MapPin size={16} aria-hidden />
                {service.location}
              </li>
            )}
          </ul>

          {date ? (
            <>
              <div className="day-strip" role="group" aria-label="Day">
                {strip.map((d) => {
                  const p = info.get(d.date)!;
                  return (
                    <button key={d.date} type="button" aria-pressed={d.date === date} aria-label={p.label} onClick={() => chooseDay(d.date)}>
                      <span>{p.weekday}</span>
                      <strong>{p.day}</strong>
                      <span>{p.month}</span>
                    </button>
                  );
                })}
              </div>
              <p className="booking-day" aria-live="polite">
                <strong>{info.get(date)!.label}</strong>
                {isSoonest ? <span className="tag">Soonest opening</span> : <span className="muted">{slots.length} free</span>}
              </p>
              <div className="time-grid" role="group" aria-label="Free times" key={`${serviceId}-${date}`}>
                {shown.map((t) => (
                  <button key={t} type="button" aria-pressed={t === time} onClick={() => setTime(t === time ? "" : t)}>
                    {timeLabels[t]}
                  </button>
                ))}
              </div>
              {slots.length > shown.length && (
                <button type="button" className="more-times" onClick={() => setShowAll(true)}>
                  Show all {slots.length} times
                </button>
              )}
              <Link href={`/book?service=${serviceId}&date=${date}${time ? `&time=${time}` : ""}`} prefetch={false} className="btn btn-large btn-block">
                <LinkLabel>{time ? `Continue with ${timeLabels[time]}` : "Continue to booking"}</LinkLabel>
              </Link>
            </>
          ) : (
            <p className="empty">This service has no free times in the next few weeks. Please try another one.</p>
          )}
        </div>
      </section>

      <section className="panel panel-lavender rise" style={{ "--i": 5 } as React.CSSProperties} aria-labelledby="calendar-title">
        <div className="calendar-window">
          <div className="calendar-bar">
            <strong>{period}</strong>
            <span className="muted">{service.name}</span>
          </div>
          <div className="calendar-week" aria-hidden>
            {WEEKDAYS.map((w) => (
              <span key={w}>{w}</span>
            ))}
          </div>
          <div className="calendar-grid" role="group" aria-label={`Days with free times for ${service.name}`}>
            {dates.map((d, i) => {
              const open = openDays.get(d.date);
              const style = { "--c": i } as React.CSSProperties;
              const number = (
                <span className={`cell-number ${d.date === today ? "today" : ""}`}>
                  {d.day}
                  {(d.day === "1" || i === 0) && <span className="cell-month"> {d.month}</span>}
                </span>
              );
              return open ? (
                <button key={d.date} type="button" className="cell" style={style} aria-pressed={d.date === date} aria-label={`${d.label}, ${open.length} free`} onClick={() => chooseFromCalendar(d.date)}>
                  {number}
                  <span className="cell-free">
                    {open.length}
                    <span className="cell-word"> free</span>
                  </span>
                </button>
              ) : (
                <span key={d.date} className={`cell cell-closed ${d.date < today ? "cell-past" : ""}`} style={style} aria-hidden>
                  {number}
                </span>
              );
            })}
          </div>
        </div>
        <div className="calendar-copy">
          <h2 id="calendar-title">Every open day, at a glance</h2>
          <p>Pick a day to see its free times. The number is how many are left.</p>
          <Legend />
          {children}
        </div>
      </section>
    </div>
  );
}
