import Link from "next/link";
import LinkLabel from "@/components/LinkLabel";
import ServiceIcon from "@/components/ServiceIcon";
import { SEARCH_DAYS, type BookableService, type OpenDay } from "@/lib/openings";
import { formatDayMonth, formatTime } from "@/lib/time";

/** A bookable service with its next free time. The whole card is one link. */
export default function ServiceCard({ service, next, href, as: Heading = "h3" }: { service: BookableService; next?: OpenDay; href: string; as?: "h2" | "h3" }) {
  return (
    <article className="offer">
      <span className="offer-art" aria-hidden>
        <span className="offer-icon">
          <ServiceIcon name={service.name} details={`${service.specialty} ${service.description}`} size={26} />
        </span>
      </span>
      <div className="offer-body">
        <Heading className="offer-name">{service.name}</Heading>
        {service.description && <p className="offer-text">{service.description}</p>}
        <p className="offer-who">
          {service.provider_name}
          <span>
            {service.duration_minutes} minutes{service.location && ` · ${service.location}`}
          </span>
        </p>
        <p className="offer-next">
          {next ? (
            <>
              Next free: <strong>{formatDayMonth(next.date)}, {formatTime(next.slots[0])}</strong>
            </>
          ) : (
            `No free times in the next ${SEARCH_DAYS} days`
          )}
        </p>
        <Link href={href} prefetch={false} className="offer-link" aria-label={`Choose a time for ${service.name}`}>
          <LinkLabel>Choose a time</LinkLabel>
        </Link>
      </div>
    </article>
  );
}
