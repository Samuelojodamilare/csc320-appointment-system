import Link from "next/link";
import Pager from "@/components/Pager";
import Shell from "@/components/Shell";
import { AppointmentTable, Flash, param, type SearchParams } from "@/components/ui";
import { countAppointments, listAppointments, PAGE_SIZE } from "@/lib/appointments";
import { requireUser } from "@/lib/auth";

const VIEWS = [
  ["upcoming", "Upcoming"],
  ["history", "History"],
  ["all", "All"],
];

export default async function AppointmentsPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  const sp = await searchParams;
  const view = VIEWS.some(([v]) => v === param(sp, "view")) ? param(sp, "view") : "upcoming";
  const status = param(sp, "status");
  const q = param(sp, "q");
  const total = countAppointments(user, view, status, q);
  const page = Math.min(Math.max(1, Math.trunc(Number(param(sp, "page"))) || 1), Math.max(1, Math.ceil(total / PAGE_SIZE)));
  const rows = listAppointments(user, view, status, q, page);
  const pageHref = (n: number) => `/appointments?${new URLSearchParams({ view, ...(status && { status }), ...(q && { q }), page: String(n) })}`;
  const title = user.role === "client" ? "My appointments" : user.role === "provider" ? "My schedule" : "All appointments";
  return (
    <Shell user={user}>
      <div className="page-head">
        <div>
          <h1>{title}</h1>
          <p className="muted">Upcoming bookings and the full history of past, cancelled and missed appointments.</p>
        </div>
        {user.role === "client" && (
          <Link href="/book" className="btn">
            + Book appointment
          </Link>
        )}
      </div>
      <Flash sp={sp} />
      <div className="tabs">
        {VIEWS.map(([v, label]) => (
          <Link key={v} href={`/appointments?view=${v}`} className={`tab ${v === view ? "active" : ""}`}>
            {label}
          </Link>
        ))}
      </div>
      <div className="card">
        <form method="get" className="inline-form" style={{ marginBottom: 14 }}>
          <input type="hidden" name="view" value={view} />
          <div>
            <label htmlFor="q">Search</label>
            <input id="q" name="q" defaultValue={q} placeholder="Reference, name or service" />
          </div>
          <div>
            <label htmlFor="status">Status</label>
            <select id="status" name="status" defaultValue={status}>
              <option value="">Any status</option>
              <option value="booked">Confirmed</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
              <option value="no_show">No-show</option>
            </select>
          </div>
          <button className="btn btn-outline" type="submit">
            Filter
          </button>
        </form>
        <AppointmentTable rows={rows} role={user.role} />
        <Pager page={page} size={PAGE_SIZE} total={total} what={total === 1 ? "appointment" : "appointments"} href={pageHref} />
      </div>
    </Shell>
  );
}
