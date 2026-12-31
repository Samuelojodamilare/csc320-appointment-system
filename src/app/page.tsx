import { BellRing, CalendarClock, Check, History, ShieldCheck, UsersRound } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import LinkLabel from "@/components/LinkLabel";
import Reveal from "@/components/Reveal";
import SchedulePreview, { type PreviewDate, type PreviewService } from "@/components/SchedulePreview";
import ServiceCard from "@/components/ServiceCard";
import ServiceIcon, { serviceHue } from "@/components/ServiceIcon";
import Shell from "@/components/Shell";
import { getCurrentUser } from "@/lib/auth";
import { calendarWeeks, listBookableServices, nextOpenDays, SEARCH_DAYS, type BookableService, type OpenDay } from "@/lib/openings";
import { getNumberSetting, getReminderHours, getSettings } from "@/lib/settings";
import { dateParts, formatDayMonth, formatPeriod, formatTime, todayLocal } from "@/lib/time";
import "./scheduling.css";
import "./landing.css";

const MAX_SERVICES = 6;

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const listOf = (items: string[]) => new Intl.ListFormat("en-GB", { type: "conjunction" }).format(items);
const startOf = (days: OpenDay[]) => (days[0] ? `${days[0].date}T${days[0].slots[0]}` : "9999");
const rise = (i: number) => ({ className: "rise", style: { "--i": i } as React.CSSProperties });

interface Offer {
  service: BookableService;
  days: OpenDay[];
}

export default async function Home() {
  if (await getCurrentUser()) redirect("/dashboard");

  const services = listBookableServices();
  const offers: Offer[] = services.slice(0, MAX_SERVICES).map((service) => ({ service, days: nextOpenDays(service) }));
  const org = getSettings().organisation_name;
  const cutoff = getNumberSetting("cancellation_cutoff_hours");
  const reminders = [...getReminderHours()].sort((a, b) => b - a).map((h) => plural(h, "hour"));

  return (
    <Shell user={null} fullWidth>
      <section className="hero">
        <div className="section-inner">
          <div className="hero-copy">
            <h1>
              <span {...rise(0)}>Book the time</span> <span className="tone rise" style={rise(1).style}>that suits you.</span>
            </h1>
            <p {...rise(2)}>See every open slot at {org}, choose the one you want and manage your appointment from one place.</p>
            <div className="hero-actions rise" style={rise(3).style}>
              <Link href="/book" className="btn btn-large">
                <LinkLabel>Book an appointment</LinkLabel>
              </Link>
              <Link href="#how-it-works" className="btn btn-outline btn-large">
                See how it works
              </Link>
            </div>
          </div>
          <Preview offers={offers}>
            {reminders.length > 0 && (
              <p className="reminder-chip">
                <span className="hue-disc hue-peach">
                  <BellRing size={18} aria-hidden />
                </span>
                <span>In-app reminders {listOf(reminders)} before</span>
              </p>
            )}
          </Preview>
        </div>
      </section>

      <section className="section" id="services">
        <div className="section-inner">
          <Reveal className="section-head">
            <h2>
              Services <span className="tone">you can book online</span>
            </h2>
            <p>Each card shows the provider&apos;s next free time.</p>
          </Reveal>
          {offers.length === 0 ? (
            <div className="card empty">No services are open for booking yet. Please check back soon.</div>
          ) : (
            <Reveal className={`service-grid cols-${offers.length === 4 ? 4 : Math.min(offers.length, 3)}`}>
              {offers.map((o) => (
                <ServiceCard key={o.service.id} service={o.service} next={o.days[0]} href={`/book?service=${o.service.id}${o.days[0] ? `&date=${o.days[0].date}` : ""}`} />
              ))}
            </Reveal>
          )}
          {services.length > offers.length && (
            <p className="more">
              <Link href="/book" className="btn btn-outline">
                See all {services.length} services
              </Link>
            </p>
          )}
        </div>
      </section>

      <section className="section" id="how-it-works">
        <div className="section-inner">
          <Reveal className="section-head">
            <h2>
              Three steps, <span className="tone">then you are booked</span>
            </h2>
            <p>
              You need a client account to book. <Link href="/register">Create an account</Link> with your name, email address and a password.
            </p>
          </Reveal>
          <Reveal as="ol" className="step-panels">
            <li className="step-panel hue-periwinkle">
              <h3>1. Choose a service</h3>
              <p>Compare what each provider offers, how long it takes and where it happens.</p>
              <div className="step-art" aria-hidden>
                {offers.slice(0, 3).map(({ service: s }) => (
                  <span className={`art-row ${serviceHue(s)}`} key={s.id}>
                    <ServiceIcon service={s} size={18} />
                    {s.name}
                  </span>
                ))}
              </div>
            </li>
            <li className="step-panel">
              <h3>2. Pick a free time</h3>
              <p>Every time is checked again when you confirm, so two people cannot take the same slot.</p>
              <div className="step-art art-times" aria-hidden>
                {(offers.find((o) => o.days.length > 0)?.days[0].slots ?? []).slice(0, 6).map((t) => (
                  <span key={t}>{formatTime(t)}</span>
                ))}
              </div>
            </li>
            <li className="step-panel hue-mint">
              <h3>3. Get your confirmation</h3>
              <p>Everything about your appointment is saved in your account.</p>
              <div className="step-art" aria-hidden>
                {["Reference number", "Provider notified", ...(reminders.length > 0 ? ["Reminders scheduled"] : [])].map((t) => (
                  <span className="art-row" key={t}>
                    <Check size={18} />
                    {t}
                  </span>
                ))}
              </div>
            </li>
          </Reveal>
        </div>
      </section>

      <section className="section section-mist">
        <div className="section-inner after">
          <Reveal>
            <h2>
              Plans change. <span className="tone">Your booking can too.</span>
            </h2>
          </Reveal>
          <Reveal as="ul" className="after-list">
            <li>
              <span className="hue-disc hue-periwinkle">
                <CalendarClock size={22} aria-hidden />
              </span>
              <div>
                <h3>Move or cancel it yourself</h3>
                <p>{cutoff > 0 ? `Change your appointment online up to ${plural(cutoff, "hour")} before it starts.` : "Change your appointment online at any time before it starts."}</p>
              </div>
            </li>
            <li>
              <span className="hue-disc hue-peach">
                <BellRing size={22} aria-hidden />
              </span>
              <div>
                <h3>Get reminded in the app</h3>
                <p>{reminders.length > 0 ? `Reminders are set for ${listOf(reminders)} before your appointment.` : "Updates about your appointment appear in your account."}</p>
              </div>
            </li>
            <li>
              <span className="hue-disc">
                <History size={22} aria-hidden />
              </span>
              <div>
                <h3>Look back at every visit</h3>
                <p>Each appointment keeps its full history: when it was booked, moved, cancelled or completed.</p>
              </div>
            </li>
          </Reveal>
        </div>
      </section>

      <section className="section" id="staff">
        <div className="section-inner">
          <Reveal className="staff">
            <div className="staff-copy">
              <h2>
                Built for the people <span className="tone">running the service</span>
              </h2>
              <p>Staff accounts are created by an administrator.</p>
              <Link href="/login" className="btn btn-outline">
                Staff log in
              </Link>
            </div>
            <div className="staff-role">
              <UsersRound size={24} strokeWidth={1.75} aria-hidden />
              <h3>Providers</h3>
              <p>Set weekly hours, block days off, choose which services to offer and see the day&apos;s appointments.</p>
            </div>
            <div className="staff-role">
              <ShieldCheck size={24} strokeWidth={1.75} aria-hidden />
              <h3>Administrators</h3>
              <p>Manage accounts, booking rules and reminders, and see how appointments are going across the organisation.</p>
            </div>
          </Reveal>
          <Reveal>
            <div className="closing">
              <h2>Your next appointment is a few taps away.</h2>
              <Link href="/book" className="btn btn-large btn-light">
                <LinkLabel>Book an appointment</LinkLabel>
              </Link>
            </div>
          </Reveal>
        </div>
      </section>
    </Shell>
  );
}

/** Prepares live availability for the interactive preview. */
function Preview({ offers, children }: { offers: Offer[]; children: React.ReactNode }) {
  const soonest = [...offers].sort((a, b) => startOf(a.days).localeCompare(startOf(b.days)))[0];
  if (!soonest?.days.length) {
    return (
      <div className="panel panel-lavender panel-empty rise" style={rise(4).style}>
        <h2>No free times just now</h2>
        <p>Providers have no open times in the next {SEARCH_DAYS} days. Please check back soon.</p>
      </div>
    );
  }
  const services: PreviewService[] = offers.map(({ service: s, days }) => ({ id: s.id, name: s.name, provider: s.provider_name, minutes: s.duration_minutes, location: s.location, days }));
  const dates: PreviewDate[] = calendarWeeks().map((date) => ({ date, ...dateParts(date), label: formatDayMonth(date) }));
  const times = new Set(offers.flatMap((o) => o.days.flatMap((d) => d.slots)));
  return (
    <SchedulePreview
      services={services}
      dates={dates}
      timeLabels={Object.fromEntries([...times].map((t) => [t, formatTime(t)]))}
      today={todayLocal()}
      soonestId={soonest.service.id}
      period={formatPeriod(dates.map((d) => d.date))}
    >
      {children}
    </SchedulePreview>
  );
}
