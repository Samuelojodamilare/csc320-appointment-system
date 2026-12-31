import { CalendarPlus, UserPlus } from "lucide-react";
import Link from "next/link";
import { STATUS_LABEL } from "@/components/ui";
import { providerLoads, statusCounts, STATUSES, type ProviderLoad, type StatusCounts } from "@/lib/admin-dashboard";
import { initials } from "@/lib/initials";

/** Providers shown before the rest are folded away. */
const SHOWN = 5;

const plural = (n: number) => `${n} appointment${n === 1 ? "" : "s"}`;
const inWords = (counts: StatusCounts) =>
  STATUSES.filter((s) => counts[s] > 0)
    .map((s) => `${counts[s]} ${STATUS_LABEL[s].toLowerCase()}`)
    .join(" · ");

export async function StatusChart() {
  const counts = statusCounts();
  const total = STATUSES.reduce((sum, s) => sum + counts[s], 0);
  return (
    <section className="card rise" style={{ "--i": 5 } as React.CSSProperties} aria-labelledby="by-status">
      <h2 id="by-status">Appointments by status</h2>
      <p className="meaning">Every appointment on record. Confirmed includes any still waiting for an outcome.</p>
      {total === 0 ? (
        <div className="blank">
          <span className="hue-disc hue-periwinkle">
            <CalendarPlus size={22} aria-hidden />
          </span>
          <p>No appointments yet. The chart fills in when the first client books.</p>
        </div>
      ) : (
        <div className="donut-row">
          <Donut counts={counts} total={total} />
          <ul className="legend">
            {STATUSES.map((s) => (
              <li key={s}>
                <Link href={`/appointments?view=all&status=${s}`} aria-label={`${STATUS_LABEL[s]}: ${plural(counts[s])}`}>
                  <span className={`swatch fill-${s}`} aria-hidden />
                  {STATUS_LABEL[s]}
                  <strong>{counts[s]}</strong>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function Donut({ counts, total }: { counts: StatusCounts; total: number }) {
  const present = STATUSES.filter((s) => counts[s] > 0);
  const gap = present.length > 1 ? 0.7 : 0;
  let start = 0;
  return (
    <div className="donut">
      <svg viewBox="0 0 200 200" role="img" aria-label={`${plural(total)}: ${inWords(counts)}`}>
        {present.map((s) => {
          const share = (counts[s] / total) * 100;
          const offset = -start - gap / 2;
          start += share;
          return (
            <circle key={s} className={`arc line-${s}`} cx="100" cy="100" r="86" pathLength="100" strokeDasharray={`${Math.max(share - gap, 0.5)} 100`} strokeDashoffset={offset}>
              <title>{`${STATUS_LABEL[s]}: ${counts[s]}`}</title>
            </circle>
          );
        })}
      </svg>
      <p aria-hidden>
        <strong>{total}</strong>
        <span>in total</span>
      </p>
    </div>
  );
}

export async function ProviderChart() {
  const providers = providerLoads();
  const most = Math.max(1, ...providers.map((p) => p.total));
  const rest = providers.slice(SHOWN);
  return (
    <section className="card rise" style={{ "--i": 6 } as React.CSSProperties} aria-labelledby="by-provider">
      <h2 id="by-provider">By provider</h2>
      <p className="meaning">All appointments assigned to each provider. Longer bars mean more appointments.</p>
      {providers.length === 0 ? (
        <div className="blank">
          <span className="hue-disc hue-mint">
            <UserPlus size={22} aria-hidden />
          </span>
          <p>No providers yet. Clients can book once a provider has services and hours.</p>
          <Link href="/admin/users" className="btn">
            Add a provider
          </Link>
        </div>
      ) : (
        <>
          <ul className="key" aria-label="Colours">
            {STATUSES.map((s) => (
              <li key={s}>
                <span className={`swatch fill-${s}`} aria-hidden />
                {STATUS_LABEL[s]}
              </li>
            ))}
          </ul>
          <ProviderBars providers={providers.slice(0, SHOWN)} most={most} />
          {rest.length > 0 && (
            <details className="more">
              <summary>
                Show {rest.length} more provider{rest.length === 1 ? "" : "s"}
              </summary>
              <ProviderBars providers={rest} most={most} />
            </details>
          )}
        </>
      )}
    </section>
  );
}

function ProviderBars({ providers, most }: { providers: ProviderLoad[]; most: number }) {
  return (
    <ul className="loads">
      {providers.map((p) => (
        <li key={p.id}>
          <Link href={`/appointments?view=all&q=${encodeURIComponent(p.name)}`} className="load">
            <span className="load-face" aria-hidden>
              {initials(p.name)}
            </span>
            <span className="load-name">
              <strong>{p.name}</strong>
              {!p.is_active && <span className="badge badge-off">Inactive</span>}
            </span>
            <span className="load-total">
              {p.total}
              <span className="sr-only"> {p.total === 1 ? "appointment" : "appointments"}</span>
            </span>
            <span className="load-track" aria-hidden>
              <span className="load-bar" style={{ width: `${(p.total / most) * 100}%` }}>
                {STATUSES.filter((s) => p[s] > 0).map((s) => (
                  <span key={s} className={`fill-${s}`} style={{ flexGrow: p[s] }} title={`${STATUS_LABEL[s]}: ${p[s]}`} />
                ))}
              </span>
            </span>
            <span className="load-detail">{p.total === 0 ? "No appointments yet" : inWords(p)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
