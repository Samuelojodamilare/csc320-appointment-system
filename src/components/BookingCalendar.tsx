import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { Legend, WEEKDAYS } from "@/components/calendar";
import LinkPending from "@/components/LinkPending";
import { dateParts, formatDayMonth, formatPeriod } from "@/lib/time";

/** Five weeks of a provider's calendar, like the one on the landing page. Days with free times are links, so it works without JavaScript. */
export default function BookingCalendar({ days, open, selected, today, dayHref, previous, next }: {
  days: string[]; // whole weeks, starting on a Monday
  open: Map<string, number>;
  selected: string;
  today: string;
  dayHref: (date: string) => string;
  previous?: string;
  next?: string;
}) {
  return (
    <section className="weeks" aria-label="Choose a day">
      <div className="calendar-bar">
        <strong aria-live="polite">{formatPeriod(days)}</strong>
        {(previous || next) && (
          <div className="weeks-nav">
            <WeeksLink href={previous} label="Earlier weeks" icon={<ChevronLeft size={20} aria-hidden />} />
            <WeeksLink href={next} label="Later weeks" icon={<ChevronRight size={20} aria-hidden />} />
          </div>
        )}
      </div>
      <div className="calendar-week" aria-hidden>
        {WEEKDAYS.map((w) => (
          <span key={w}>{w}</span>
        ))}
      </div>
      <div className="calendar-grid" key={days[0]}>
        {days.map((date, i) => {
          const free = open.get(date);
          const { day, month } = dateParts(date);
          const number = (
            <span className={`cell-number ${date === today ? "today" : ""}`}>
              {day}
              {(day === "1" || i === 0) && <span className="cell-month"> {month}</span>}
            </span>
          );
          return free ? (
            <Link key={date} href={dayHref(date)} prefetch={false} scroll={false} className="cell" aria-current={date === selected ? "true" : undefined} aria-label={`${formatDayMonth(date)}, ${free} free${date === selected ? ", selected" : ""}`}>
              {number}
              <span className="cell-free">
                {free}
                <span className="cell-word"> free</span>
              </span>
              <LinkPending />
            </Link>
          ) : (
            <span key={date} className={`cell cell-closed ${date === selected ? "cell-chosen" : ""}`} aria-hidden>
              {number}
            </span>
          );
        })}
      </div>
      <Legend />
    </section>
  );
}

function WeeksLink({ href, label, icon }: { href?: string; label: string; icon: React.ReactNode }) {
  return href ? (
    <Link href={href} prefetch={false} scroll={false} className="weeks-link" aria-label={label}>
      {icon}
    </Link>
  ) : (
    <span className="weeks-link weeks-link-off" aria-hidden>
      {icon}
    </span>
  );
}
