import Link from "next/link";
import { readNotice } from "@/lib/notice";
import { formatDateTime, formatTime } from "@/lib/time";
import type { AppointmentRow, Role } from "@/lib/types";

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export function param(sp: Record<string, string | string[] | undefined>, key: string): string {
  const v = sp[key];
  return Array.isArray(v) ? v[0] ?? "" : v ?? "";
}

/** Shows the one-time message left by the last form submission, if there is one. */
export async function Flash({ sp }: { sp: Record<string, string | string[] | undefined> }) {
  const notice = await readNotice(param(sp, "notice"));
  if (!notice) return null;
  return (
    <div className={`alert alert-${notice.kind}`} role={notice.kind === "error" ? "alert" : "status"}>
      {notice.message}
    </div>
  );
}

const STATUS_LABEL: Record<string, string> = { booked: "Booked", completed: "Completed", cancelled: "Cancelled", no_show: "No-show" };

export function StatusBadge({ status }: { status: string }) {
  return <span className={`badge badge-${status}`}>{STATUS_LABEL[status] ?? status}</span>;
}

export function AppointmentTable({ rows, role }: { rows: AppointmentRow[]; role: Role }) {
  if (rows.length === 0) return <div className="empty">No appointments to show.</div>;
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Reference</th>
            <th>Date and time</th>
            <th>Service</th>
            {role !== "client" && <th>Client</th>}
            {role !== "provider" && <th>Provider</th>}
            <th>Status</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((a) => (
            <tr key={a.id}>
              <td className="mono">{a.reference_code}</td>
              <td>
                {formatDateTime(a.start_at)}
                <div className="muted small">until {formatTime(a.end_at)}</div>
              </td>
              <td>{a.service_name}</td>
              {role !== "client" && <td>{a.client_name}</td>}
              {role !== "provider" && <td>{a.provider_name}</td>}
              <td>
                <StatusBadge status={a.status} />
              </td>
              <td>
                <Link href={`/appointments/${a.id}`} className="btn btn-outline btn-small">
                  View
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
