import Link from "next/link";
import { logoutAction } from "@/app/actions";
import { one } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import type { User } from "@/lib/types";

const LINKS: Record<string, { href: string; label: string }[]> = {
  client: [
    { href: "/dashboard", label: "Dashboard" },
    { href: "/book", label: "Book appointment" },
    { href: "/appointments", label: "My appointments" },
  ],
  provider: [
    { href: "/dashboard", label: "Today" },
    { href: "/appointments", label: "Appointments" },
    { href: "/provider/availability", label: "Availability & services" },
  ],
  admin: [
    { href: "/admin", label: "Overview" },
    { href: "/appointments", label: "All appointments" },
    { href: "/admin/users", label: "Users" },
    { href: "/admin/outbox", label: "Reminders & emails" },
    { href: "/admin/settings", label: "Settings" },
  ],
};

export default function Shell({ user, children }: { user: User | null; children: React.ReactNode }) {
  const org = getSettings().organisation_name;
  const unread = user ? (one<{ n: number }>("SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND is_read = 0", user.id)?.n ?? 0) : 0;
  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <Link href={user ? "/dashboard" : "/"} className="brand">
            <span className="brand-mark">OA</span> OASMS
            <span className="small" style={{ fontWeight: 400, color: "#9fb0e8" }}>
              {org}
            </span>
          </Link>
          <nav className="nav">
            {user && LINKS[user.role].map((l) => (
              <Link key={l.href} href={l.href}>
                {l.label}
              </Link>
            ))}
          </nav>
          {user ? (
            <div className="userbox">
              <Link href="/notifications" className="bell" title="Notifications">
                Alerts{unread > 0 && <span className="bell-count">{unread}</span>}
              </Link>
              <span>{user.full_name}</span>
              <span className="role-pill">{user.role}</span>
              <form action={logoutAction}>
                <button className="linkbtn" type="submit">
                  Log out
                </button>
              </form>
            </div>
          ) : (
            <div className="userbox">
              <Link href="/login" style={{ color: "#fff" }}>
                Log in
              </Link>
              <Link href="/register" className="btn btn-small">
                Create account
              </Link>
            </div>
          )}
        </div>
      </header>
      <main className="container">{children}</main>
      <footer className="foot">OASMS · CSC 320 Software Laboratory group project</footer>
    </>
  );
}
