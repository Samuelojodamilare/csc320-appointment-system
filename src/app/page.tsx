import { ArrowRight, Bell, CalendarClock, Clock, History, MapPin, UserRound } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import Shell from "@/components/Shell";
import { DateTile } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { listBookableServices, nextOpenDays, SEARCH_DAYS, type BookableService, type OpenDay } from "@/lib/openings";
import { getNumberSetting, getReminderHours, getSettings } from "@/lib/settings";
import { formatDate, formatTime } from "@/lib/time";
import "./landing.css";

const MAX_SERVICES = 6;
const HERO_DAYS = 4;
const HERO_TIMES = 4;

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const listOf = (items: string[]) => new Intl.ListFormat("en-GB", { type: "conjunction" }).format(items);
const bookingPath = (service: BookableService, day?: OpenDay) => `/book?service=${service.id}${day ? `&date=${day.date}` : ""}`;

export default async function Home() {
  if (await getCurrentUser()) redirect("/dashboard");

  const services = listBookableServices().map((service) => ({ service, next: nextOpenDays(service, 1)[0] as OpenDay | undefined }));
  const shown = services.slice(0, MAX_SERVICES);
  const soonest = services
    .filter((s) => s.next)
    .sort((a, b) => `${a.next!.date}T${a.next!.slots[0]}`.localeCompare(`${b.next!.date}T${b.next!.slots[0]}`))[0]?.service;

  const cutoff = getNumberSetting("cancellation_cutoff_hours");
  const reminders = [...getReminderHours()].sort((a, b) => b - a).map((h) => plural(h, "hour"));

  return (
    <Shell user={null} fullWidth>
      <section className="hero">
        <div className="section-inner hero-inner">
          <div className="hero-copy">
            <h1>
              <span>See real free times.</span> <span>Book the one that suits you.</span>
            </h1>
            <p>Choose a service at {getSettings().organisation_name}, pick a time that is open right now, and manage your appointment from one place.</p>
            <div className="row">
              <Link href="/book" className="btn btn-large">
                Book an appointment
                <ArrowRight size={18} aria-hidden />
              </Link>
              <Link href="#how-it-works" className="btn btn-outline btn-large">
                How it works
              </Link>
            </div>
          </div>
          <SoonestOpening service={soonest} />
        </div>
      </section>

      <section className="section" id="services">
        <div className="section-inner">
          <div className="section-head">
            <h2>Services you can book</h2>
            <p>Free times come straight from each provider&apos;s calendar.</p>
          </div>
          {shown.length === 0 ? (
            <div className="card empty">No services are open for booking yet. Please check back soon.</div>
          ) : (
            <div className={`service-grid ${shown.length === 2 || shown.length === 4 ? "service-grid-even" : ""}`}>
              {shown.map(({ service, next }) => (
                <article className="offer" key={service.id}>
                  <h3>{service.name}</h3>
                  {service.description && <p className="offer-text">{service.description}</p>}
                  <ul className="facts">
                    <li>
                      <UserRound size={16} aria-hidden />
                      <span>
                        {service.provider_name}
                        {service.specialty && `, ${service.specialty}`}
                      </span>
                    </li>
                    <li>
                      <Clock size={16} aria-hidden />
                      {service.duration_minutes} minutes
                    </li>
                    {service.location && (
                      <li>
                        <MapPin size={16} aria-hidden />
                        {service.location}
                      </li>
                    )}
                  </ul>
                  <div className="offer-foot">
                    <p>{next ? <>Next free: <strong>{formatDate(next.date).replace(/ \d{4}$/, "")}, {formatTime(next.slots[0])}</strong></> : `No free times in the next ${SEARCH_DAYS} days`}</p>
                    <Link href={bookingPath(service, next)} className="btn btn-outline" aria-label={`Choose a time for ${service.name}`}>
                      Choose a time
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
          {services.length > shown.length && (
            <Link href="/book" className="btn btn-outline more">
              See all {services.length} services
            </Link>
          )}
        </div>
      </section>

      <section className="section section-white" id="how-it-works">
        <div className="section-inner split">
          <div className="section-head">
            <h2>Booked in three steps</h2>
            <p>You need a client account to book. It takes a name, an email address and a password.</p>
            <Link href="/register" className="btn btn-outline">
              Create an account
            </Link>
          </div>
          <ol className="steps-list">
            <li>
              <h3>Choose a service</h3>
              <p>Compare what each provider offers, how long it takes and where it happens.</p>
            </li>
            <li>
              <h3>Pick a free time</h3>
              <p>You only see times that are open. Each one is checked again when you book, so two people cannot take the same slot.</p>
            </li>
            <li>
              <h3>Get your confirmation</h3>
              <p>Your booking is saved with a reference number, and the provider is told straight away.</p>
            </li>
          </ol>
        </div>
      </section>

      <section className="section section-plum">
        <div className="section-inner">
          <h2>Plans change. Your booking can too.</h2>
          <ul className="after-list">
            <li>
              <CalendarClock size={20} aria-hidden />
              <h3>Move or cancel it yourself</h3>
              <p>{cutoff > 0 ? `Change your appointment online up to ${plural(cutoff, "hour")} before it starts.` : "Change your appointment online at any time before it starts."}</p>
            </li>
            <li>
              <Bell size={20} aria-hidden />
              <h3>Get reminded in the app</h3>
              <p>{reminders.length > 0 ? `Reminders are set for ${listOf(reminders)} before your appointment.` : "Updates about your appointment appear in your account."}</p>
            </li>
            <li>
              <History size={20} aria-hidden />
              <h3>Look back at every visit</h3>
              <p>Each appointment keeps its full history: when it was booked, moved, cancelled or completed.</p>
            </li>
          </ul>
        </div>
      </section>

      <section className="section" id="staff">
        <div className="section-inner split">
          <div className="section-head">
            <h2>For the people running the service</h2>
            <p>Staff accounts are created by an administrator.</p>
            <Link href="/login" className="btn btn-outline">
              Staff log in
            </Link>
          </div>
          <dl className="staff-list">
            <div>
              <dt>Providers</dt>
              <dd>Set weekly hours, block days off, choose which services to offer and see the day&apos;s appointments.</dd>
            </div>
            <div>
              <dt>Administrators</dt>
              <dd>Manage accounts, booking rules and reminders, and see how appointments are going across the organisation.</dd>
            </div>
          </dl>
        </div>
      </section>
    </Shell>
  );
}

/** Live availability for the service with the earliest free time. */
function SoonestOpening({ service }: { service: BookableService | undefined }) {
  if (!service) {
    return (
      <div className="opening">
        <h2>No free times just now</h2>
        <p className="muted">Providers have no open times in the next {SEARCH_DAYS} days. Please check back soon.</p>
      </div>
    );
  }
  const days = nextOpenDays(service, HERO_DAYS);
  const first = days[0];
  const more = first.slots.length - HERO_TIMES;
  return (
    <div className="opening">
      <p className="opening-label">Soonest opening</p>
      <h2>{service.name}</h2>
      <p className="muted">
        {service.provider_name} · {service.duration_minutes} minutes
      </p>
      <ul className="opening-days">
        {days.map((d) => (
          <li key={d.date}>
            <Link href={bookingPath(service, d)} aria-label={`${formatDate(d.date)}, ${plural(d.slots.length, "free time")}`}>
              <DateTile date={d.date} />
              <span>{d.slots.length} free</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="opening-times">
        <p>
          <strong>{formatDate(first.date)}</strong>
        </p>
        <p>
          {first.slots.slice(0, HERO_TIMES).map(formatTime).join(", ")}
          {more > 0 && ` and ${more} more`}
        </p>
      </div>
      <Link href={bookingPath(service, first)} className="btn btn-block">
        Choose a time
      </Link>
    </div>
  );
}
