import {
  addAvailabilityAction,
  addServiceAction,
  addTimeOffAction,
  deleteAvailabilityAction,
  deleteTimeOffAction,
  toggleServiceAction,
} from "@/app/actions";
import Shell from "@/components/Shell";
import { Flash, type SearchParams } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { all } from "@/lib/db";
import { DAY_NAMES, formatDate, formatTime, todayLocal } from "@/lib/time";
import type { Service } from "@/lib/types";

export default async function AvailabilityPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser(["provider"]);
  const sp = await searchParams;
  const hours = all<{ id: number; day_of_week: number; start_time: string; end_time: string }>(
    "SELECT * FROM availability WHERE provider_id = ? ORDER BY CASE day_of_week WHEN 0 THEN 7 ELSE day_of_week END, start_time",
    user.id,
  );
  const off = all<{ id: number; off_date: string; reason: string | null }>(
    "SELECT * FROM time_off WHERE provider_id = ? AND off_date >= ? ORDER BY off_date",
    user.id,
    todayLocal(),
  );
  const services = all<Service>("SELECT * FROM services WHERE provider_id = ? ORDER BY name", user.id);
  return (
    <Shell user={user}>
      <h1>Availability and services</h1>
      <p className="muted">Clients can only book inside these hours. Free times update straight away.</p>
      <Flash sp={sp} />
      <div className="grid grid-2">
        <div className="card">
          <h2>Weekly working hours</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Day</th>
                  <th>From</th>
                  <th>To</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {hours.map((h) => (
                  <tr key={h.id}>
                    <td>{DAY_NAMES[h.day_of_week]}</td>
                    <td>{formatTime(h.start_time)}</td>
                    <td>{formatTime(h.end_time)}</td>
                    <td>
                      <form action={deleteAvailabilityAction}>
                        <input type="hidden" name="id" value={h.id} />
                        <button className="btn btn-outline btn-small" type="submit">
                          Remove
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {hours.length === 0 && <div className="empty">No working hours yet.</div>}
          <h3 style={{ marginTop: 18 }}>Add hours</h3>
          <form action={addAvailabilityAction} className="inline-form">
            <div>
              <label htmlFor="day_of_week">Day</label>
              <select id="day_of_week" name="day_of_week" defaultValue="1">
                {DAY_NAMES.map((d, i) => (
                  <option key={d} value={i}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="start_time">From</label>
              <input id="start_time" name="start_time" type="time" defaultValue="09:00" required />
            </div>
            <div>
              <label htmlFor="end_time">To</label>
              <input id="end_time" name="end_time" type="time" defaultValue="13:00" required />
            </div>
            <button className="btn" type="submit">
              Add
            </button>
          </form>
        </div>
        <div className="card">
          <h2>Days off</h2>
          {off.length === 0 && <div className="empty">No days off planned.</div>}
          <div className="table-wrap">
            <table>
              <tbody>
                {off.map((o) => (
                  <tr key={o.id}>
                    <td>{formatDate(o.off_date)}</td>
                    <td className="muted">{o.reason}</td>
                    <td>
                      <form action={deleteTimeOffAction}>
                        <input type="hidden" name="id" value={o.id} />
                        <button className="btn btn-outline btn-small" type="submit">
                          Reopen
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <h3 style={{ marginTop: 18 }}>Block a day</h3>
          <form action={addTimeOffAction} className="inline-form">
            <div>
              <label htmlFor="off_date">Date</label>
              <input id="off_date" name="off_date" type="date" min={todayLocal()} required />
            </div>
            <div>
              <label htmlFor="reason">Reason (optional)</label>
              <input id="reason" name="reason" placeholder="e.g. Conference" />
            </div>
            <button className="btn" type="submit">
              Block
            </button>
          </form>
        </div>
      </div>
      <div className="card">
        <h2>My services</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Service</th>
                <th>Length</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {services.map((s) => (
                <tr key={s.id}>
                  <td>
                    {s.name}
                    <div className="muted small">{s.description}</div>
                  </td>
                  <td>{s.duration_minutes} min</td>
                  <td>{s.is_active ? <span className="badge badge-on">Offered</span> : <span className="badge badge-off">Hidden</span>}</td>
                  <td>
                    <form action={toggleServiceAction}>
                      <input type="hidden" name="id" value={s.id} />
                      <button className="btn btn-outline btn-small" type="submit">
                        {s.is_active ? "Hide" : "Offer again"}
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <h3 style={{ marginTop: 18 }}>Add a service</h3>
        <form action={addServiceAction} className="inline-form">
          <div>
            <label htmlFor="name">Name</label>
            <input id="name" name="name" required />
          </div>
          <div>
            <label htmlFor="duration_minutes">Minutes</label>
            <input id="duration_minutes" name="duration_minutes" type="number" min={10} max={240} step={5} defaultValue={30} required />
          </div>
          <div style={{ flex: 2 }}>
            <label htmlFor="description">Description</label>
            <input id="description" name="description" />
          </div>
          <button className="btn" type="submit">
            Add service
          </button>
        </form>
      </div>
    </Shell>
  );
}
