import { BellRing, CalendarClock, Hash, Send } from "lucide-react";
import { bookAction, reviseBookingAction } from "@/app/actions";
import BookingCalendar from "@/components/BookingCalendar";
import { BookingSteps, StepTitle } from "@/components/BookingSteps";
import ServiceCard from "@/components/ServiceCard";
import ServiceIcon, { serviceHue } from "@/components/ServiceIcon";
import Shell from "@/components/Shell";
import SubmitButton from "@/components/SubmitButton";
import TimePicker, { type TimeGroup } from "@/components/TimePicker";
import { DateTile, Flash, param, type SearchParams } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { readNotice } from "@/lib/notice";
import { calendarPage, calendarWeeks, listBookableServices, nextOpenDays, openCounts, type BookableService } from "@/lib/openings";
import { bookingPath, safeReturnPath } from "@/lib/return-path";
import { getNumberSetting, getReminderHours } from "@/lib/settings";
import { getAvailableSlots } from "@/lib/slots";
import { addDays, addMinutes, APP_TZ, formatDate, formatDayMonth, formatTime, isValidDate, isValidTime, todayLocal } from "@/lib/time";
import { LIMITS } from "@/lib/validation";
import "../scheduling.css";
import "./booking.css";

const PARTS: [string, string, string][] = [
  ["Morning", "00:00", "12:00"],
  ["Afternoon", "12:00", "17:00"],
  ["Evening", "17:00", "24:00"],
];

const inHours = (n: number) => `${n} hour${n === 1 ? "" : "s"}`;

/** Books an appointment in three steps, each with its own address: service, date and time, review. */
export default async function BookPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const asked = { service: param(sp, "service"), date: param(sp, "date"), time: param(sp, "time") };
  const user = await requireUser(["client"], safeReturnPath(bookingPath(asked)) ?? "/book");

  // A note already typed follows the client through the steps.
  const draftId = param(sp, "draft") || param(sp, "notice");
  const notes = (await readNotice(draftId))?.values?.notes ?? "";
  const draft = notes ? draftId : "";

  const services = listBookableServices();
  const service = services.find((s) => String(s.id) === asked.service);
  const frame = (children: React.ReactNode) => (
    <Shell user={user} fullWidth>
      <div className="booking">{children}</div>
    </Shell>
  );

  if (!service) {
    return frame(
      <div className="step-in" key="service">
        <BookingSteps current={1} links={[]} />
        <div className="booking-head">
          <StepTitle>
            What would you <span className="tone">like to book?</span>
          </StepTitle>
          <p>Choose a service to see its free times.</p>
        </div>
        <Flash sp={sp} />
        {services.length === 0 ? (
          <div className="card empty">No services are open for booking yet. Please check back soon.</div>
        ) : (
          <div className={`service-grid cols-${services.length === 4 ? 4 : Math.min(services.length, 3)}`}>
            {services.map((s) => {
              const next = nextOpenDays(s, 1, user.id)[0];
              return <ServiceCard key={s.id} as="h2" service={s} next={next} href={bookingPath({ service: s.id, date: next?.date, draft })} />;
            })}
          </div>
        )}
      </div>,
    );
  }

  const today = todayLocal();
  const dateGiven = isValidDate(asked.date);
  const date = dateGiven ? asked.date : (nextOpenDays(service, 1, user.id)[0]?.date ?? today);
  const { slots, reason } = getAvailableSlots({ providerId: service.provider_id, durationMinutes: service.duration_minutes, date, clientId: user.id });
  const time = dateGiven && isValidTime(asked.time) ? asked.time : "";
  const changeService = bookingPath({ draft });

  if (time && slots.includes(time)) {
    return frame(
      <div className="step-in" key="review">
        <BookingSteps current={3} links={[changeService, bookingPath({ service: service.id, date, draft })]} />
        <div className="booking-head">
          <StepTitle>
            Check the details, <span className="tone">then confirm</span>
          </StepTitle>
          <p>Nothing is booked until you confirm.</p>
        </div>
        <Flash sp={sp} />
        <Review service={service} date={date} time={time} notes={notes} />
      </div>,
    );
  }

  const lastPage = calendarPage(addDays(today, getNumberSetting("booking_horizon_days")));
  const page = Math.min(/^\d{1,3}$/.test(param(sp, "page")) ? Number(param(sp, "page")) : calendarPage(date), lastPage);
  const days = calendarWeeks(page);
  const pageHref = (n: number) => bookingPath({ service: service.id, date, draft, page: n });
  const groups: TimeGroup[] = PARTS.map(([name, from, to]) => ({ name, times: slots.filter((t) => t >= from && t < to).map((t) => ({ value: t, label: formatTime(t) })) })).filter((g) => g.times.length > 0);

  return frame(
    <div className="step-in" key="time">
      <BookingSteps current={2} links={[changeService]} />
      <div className="booking-head">
        <StepTitle>
          Pick a time <span className="tone">that suits you</span>
        </StepTitle>
        <p>
          {service.name} with {service.provider_name}
        </p>
      </div>
      <Flash sp={sp} />
      {time && !param(sp, "notice") && (
        <div className="alert alert-info" role="status">
          {formatTime(time)} on {formatDayMonth(date)} is no longer free. Please choose another time.
        </div>
      )}
      <TimePicker
        service={{ id: service.id, name: service.name, provider: service.provider_name, minutes: service.duration_minutes, location: service.location }}
        date={date}
        dateLabel={formatDayMonth(date)}
        groups={groups}
        reason={reason}
        zone={APP_TZ.split("/").pop()!.replaceAll("_", " ")}
        draft={draft}
        changeHref={changeService}
      >
        <BookingCalendar
          days={days}
          open={openCounts(service, days, user.id)}
          selected={date}
          today={today}
          dayHref={(d) => bookingPath({ service: service.id, date: d, draft })}
          previous={page > 0 ? pageHref(page - 1) : undefined}
          next={page < lastPage ? pageHref(page + 1) : undefined}
        />
      </TimePicker>
    </div>,
  );
}

function Review({ service, date, time, notes }: { service: BookableService; date: string; time: string; notes: string }) {
  const cutoff = getNumberSetting("cancellation_cutoff_hours");
  const reminders = [...getReminderHours()].sort((a, b) => b - a).map(inHours);
  return (
    <form action={bookAction} className="booking-layout">
      <input type="hidden" name="service_id" value={service.id} />
      <input type="hidden" name="date" value={date} />
      <input type="hidden" name="time" value={time} />
      <div className="panel panel-lavender review">
        <div className="ticket">
          <div className="ticket-top">
            <span className={`offer-icon ${serviceHue(service)}`}>
              <ServiceIcon service={service} />
            </span>
            <div>
              <h2>{service.name}</h2>
              <p>
                {service.provider_name}
                {service.specialty && `, ${service.specialty}`}
              </p>
            </div>
            <button type="submit" formAction={reviseBookingAction.bind(null, "service")} className="change">
              Change<span className="sr-only"> service</span>
            </button>
          </div>
          <div className="ticket-when">
            <DateTile date={date} />
            <div>
              <strong>
                {formatTime(time)} to {formatTime(addMinutes(`${date}T${time}`, service.duration_minutes))}
              </strong>
              <p>
                {formatDate(date)} · {service.duration_minutes} minutes
              </p>
              {service.location && <p>{service.location}</p>}
            </div>
            <button type="submit" formAction={reviseBookingAction.bind(null, "time")} className="change">
              Change<span className="sr-only"> date and time</span>
            </button>
          </div>
          <div className="ticket-note">
            <label htmlFor="notes">Reason for the visit (optional)</label>
            <textarea id="notes" name="notes" maxLength={LIMITS.note} defaultValue={notes} aria-describedby="notes-hint" />
            <p className="hint" id="notes-hint">
              Seen by {service.provider_name} and administrators. Up to {LIMITS.note} characters.
            </p>
          </div>
        </div>
      </div>
      <aside className="panel summary" aria-labelledby="after-title">
        <h2 id="after-title">When you confirm</h2>
        <div className="summary-card">
          <ul className="after-confirm">
            <li>
              <span className="hue-disc"><Hash size={18} aria-hidden /></span>
              You get a reference number
            </li>
            <li>
              <span className="hue-disc hue-mint"><Send size={18} aria-hidden /></span>
              {service.provider_name} is notified
            </li>
            {reminders.length > 0 && (
              <li>
                <span className="hue-disc hue-peach"><BellRing size={18} aria-hidden /></span>
                <span>Reminders are set for {new Intl.ListFormat("en-GB").format(reminders)} before</span>
              </li>
            )}
            <li>
              <span className="hue-disc hue-periwinkle"><CalendarClock size={18} aria-hidden /></span>
              {cutoff > 0 ? `You can move or cancel up to ${inHours(cutoff)} before it starts` : "You can move or cancel any time before it starts"}
            </li>
          </ul>
          <SubmitButton className="btn btn-large btn-block">Confirm booking</SubmitButton>
        </div>
      </aside>
    </form>
  );
}
