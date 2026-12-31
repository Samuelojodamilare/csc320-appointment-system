import { adminCreateUserAction, adminToggleUserAction } from "@/app/actions";
import Shell from "@/components/Shell";
import { Flash, type SearchParams } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { all } from "@/lib/db";
import { formatStamp } from "@/lib/time";
import { LIMITS } from "@/lib/validation";

export default async function UsersPage({ searchParams }: { searchParams: SearchParams }) {
  const admin = await requireUser(["admin"]);
  const sp = await searchParams;
  const users = all<{ id: number; full_name: string; email: string; phone: string | null; role: string; is_active: number; created_at: string; specialty: string | null }>(
    `SELECT u.*, pp.specialty FROM users u LEFT JOIN provider_profiles pp ON pp.user_id = u.id
     ORDER BY CASE u.role WHEN 'admin' THEN 0 WHEN 'provider' THEN 1 ELSE 2 END, u.full_name`,
  );
  return (
    <Shell user={admin}>
      <h1>Users</h1>
      <p className="muted">Add providers and administrators, or deactivate accounts.</p>
      <Flash sp={sp} />
      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Joined</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>
                    {u.full_name}
                    {u.specialty && <div className="muted small">{u.specialty}</div>}
                  </td>
                  <td>{u.email}</td>
                  <td style={{ textTransform: "capitalize" }}>{u.role}</td>
                  <td className="small">{formatStamp(u.created_at)}</td>
                  <td>{u.is_active ? <span className="badge badge-completed">Active</span> : <span className="badge badge-cancelled">Inactive</span>}</td>
                  <td>
                    {u.id !== admin.id && (
                      <form action={adminToggleUserAction}>
                        <input type="hidden" name="id" value={u.id} />
                        <button className="btn btn-outline btn-small" type="submit">
                          {u.is_active ? "Deactivate" : "Activate"}
                        </button>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className="card">
        <h2>Add a user</h2>
        <form action={adminCreateUserAction}>
          <div className="grid grid-3" style={{ gap: 10 }}>
            <div>
              <label htmlFor="full_name">Full name</label>
              <input id="full_name" name="full_name" required minLength={LIMITS.nameMin} maxLength={LIMITS.name} />
            </div>
            <div>
              <label htmlFor="email">Email</label>
              <input id="email" name="email" type="email" required maxLength={LIMITS.email} />
            </div>
            <div>
              <label htmlFor="phone">Phone</label>
              <input id="phone" name="phone" />
            </div>
            <div>
              <label htmlFor="role">Role</label>
              <select id="role" name="role" defaultValue="provider">
                <option value="provider">Provider</option>
                <option value="admin">Admin</option>
                <option value="client">Client</option>
              </select>
            </div>
            <div>
              <label htmlFor="specialty">Specialty (providers)</label>
              <input id="specialty" name="specialty" placeholder="e.g. Dentist" maxLength={LIMITS.specialty} />
            </div>
            <div>
              <label htmlFor="location">Location (providers)</label>
              <input id="location" name="location" placeholder="e.g. Room 3" maxLength={LIMITS.location} />
            </div>
            <div>
              <label htmlFor="password">Starting password (at least {LIMITS.passwordMin} characters)</label>
              <input id="password" name="password" type="password" minLength={LIMITS.passwordMin} maxLength={LIMITS.password} required />
            </div>
          </div>
          <button className="btn" type="submit" style={{ marginTop: 14 }}>
            Add user
          </button>
        </form>
      </div>
    </Shell>
  );
}
