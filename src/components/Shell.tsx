import { Bell, CalendarCheck, LogOut, UserRound } from "lucide-react";
import Link from "next/link";
import { logoutAction } from "@/app/actions";
import AccountMenu from "@/components/AccountMenu";
import Wordmark from "@/components/Wordmark";
import SiteMenu, { type NavLink } from "@/components/SiteMenu";
import { one } from "@/lib/db";
import { BRAND } from "@/lib/brand";
import { getSettings } from "@/lib/settings";
import type { Role, User } from "@/lib/types";

const PUBLIC_LINKS: NavLink[] = [
  { href: "/#services", label: "Services" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#staff", label: "For staff" },
];

const LINKS: Record<Role, NavLink[]> = {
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

/** Page frame. "fullWidth" lets a page lay out its own full-width sections. */
export default function Shell({ user, fullWidth = false, children }: { user: User | null; fullWidth?: boolean; children: React.ReactNode }) {
  const org = getSettings().organisation_name;
  const unread = user ? (one<{ n: number }>("SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND is_read = 0", user.id)?.n ?? 0) : 0;
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to main content
      </a>
      <header className="topbar">
        <div className={`topbar-inner ${user ? "topbar-wide" : "topbar-public"}`}>
          <Link href={user ? "/dashboard" : "/"} className="brand">
            <span className="brand-mark">
              <CalendarCheck size={18} aria-hidden />
            </span>
            <Wordmark />
            <span className="brand-org">{org}</span>
          </Link>
          <SiteMenu links={user ? LINKS[user.role] : PUBLIC_LINKS} unread={unread}>
            {user ? (
              <div className="userbox">
                <span className="user-name">
                  {user.full_name}
                  <span className="user-role">{user.role}</span>
                </span>
                <Link href="/profile" className="userlink">
                  <UserRound size={18} aria-hidden />
                  My profile
                </Link>
                <Link href="/notifications" className="userlink">
                  <Bell size={18} aria-hidden />
                  Notifications
                  {unread > 0 && (
                    <span className="count" aria-label={`${unread} unread`}>
                      {unread}
                    </span>
                  )}
                </Link>
                <form action={logoutAction}>
                  <button className="linkbtn" type="submit">
                    <LogOut size={18} aria-hidden />
                    Log out
                  </button>
                </form>
              </div>
            ) : (
              <div className="userbox">
                <Link href="/login" className="btn btn-outline">
                  Log in
                </Link>
                <Link href="/register" className="btn">
                  Create account
                </Link>
              </div>
            )}
          </SiteMenu>
          {user && <AccountMenu name={user.full_name} email={user.email} role={user.role} unread={unread} />}
        </div>
      </header>
      <main id="main" tabIndex={-1} className={fullWidth ? undefined : "container"}>
        {children}
      </main>
      <footer className="foot">
        <div className="foot-inner">
          <span>
            <strong>{BRAND.name}</strong> · {BRAND.tagline}
          </span>
          <span>
            {BRAND.project} · {BRAND.course}
          </span>
        </div>
      </footer>
    </>
  );
}
