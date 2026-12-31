"use client";

import { BellRing, CalendarCheck, CalendarDays, LayoutDashboard, Menu, PanelLeftClose, PanelLeftOpen, Settings, UsersRound, X, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Wordmark from "@/components/Wordmark";
import { SIDEBAR_COOKIE } from "@/lib/sidebar";

const LINKS: [string, string, LucideIcon][] = [
  ["/admin", "Overview", LayoutDashboard],
  ["/appointments", "All appointments", CalendarDays],
  ["/admin/users", "Users", UsersRound],
  ["/admin/outbox", "Reminders & emails", BellRing],
  ["/admin/settings", "Settings", Settings],
];

/** "/appointments/12" belongs to All appointments; "/admin/users" does not belong to Overview. */
const isCurrent = (href: string, path: string) => path === href || (href !== "/admin" && path.startsWith(`${href}/`));

function Links() {
  const path = usePathname();
  return (
    <nav className="side-nav" aria-label="Main">
      {LINKS.map(([href, label, Icon]) => (
        <Link key={href} href={href} aria-current={isCurrent(href, path) ? "page" : undefined}>
          <Icon size={20} aria-hidden />
          <span className="side-label">{label}</span>
        </Link>
      ))}
    </nav>
  );
}

function Brand() {
  return (
    <Link href="/admin" className="brand" aria-label="Temora, admin overview">
      <span className="brand-mark">
        <CalendarCheck size={18} aria-hidden />
      </span>
      <Wordmark />
    </Link>
  );
}

/** Desktop sidebar. Folded, it shows icons and names each one on hover or focus. */
export function AdminSidebar({ startFolded }: { startFolded: boolean }) {
  const [folded, setFolded] = useState(startFolded);
  // A page restored by the Back button may have been rendered before the last change.
  useLayoutEffect(() => setFolded(document.cookie.includes(`${SIDEBAR_COOKIE}=folded`)), []);
  const toggle = () => {
    document.cookie = `${SIDEBAR_COOKIE}=${folded ? "open" : "folded"}; path=/; max-age=31536000; samesite=lax`;
    setFolded(!folded);
  };
  const Icon = folded ? PanelLeftOpen : PanelLeftClose;
  return (
    <aside id="admin-sidebar" className={`sidebar ${folded ? "is-folded" : ""}`} aria-label="Admin sidebar">
      <Brand />
      <Links />
      <button type="button" className="side-toggle" aria-expanded={!folded} aria-controls="admin-sidebar" onClick={toggle}>
        <Icon size={20} aria-hidden />
        <span className="side-label">{folded ? "Expand sidebar" : "Collapse sidebar"}</span>
      </button>
    </aside>
  );
}

/** Small screens: a Menu button that opens the same links, and the account actions, in a drawer. */
export function AdminDrawer({ unread, children }: { unread: number; children: React.ReactNode }) {
  const drawer = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const path = usePathname();
  const close = () => drawer.current?.close();
  useEffect(close, [path]);
  useEffect(() => {
    const wide = matchMedia("(min-width: 1024px)");
    wide.addEventListener("change", close);
    return () => wide.removeEventListener("change", close);
  }, []);
  return (
    <>
      <button
        type="button"
        className="menu-toggle"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="admin-drawer"
        onClick={() => {
          drawer.current?.showModal();
          drawer.current?.querySelector<HTMLElement>(".drawer-close")?.focus();
          setOpen(true);
        }}
      >
        <Menu size={18} aria-hidden />
        Menu
        {unread > 0 && (
          <span className="count" aria-label={`${unread} unread notifications`}>
            {unread}
          </span>
        )}
      </button>
      <dialog
        ref={drawer}
        id="admin-drawer"
        className="drawer"
        aria-label="Admin menu"
        onClose={() => setOpen(false)}
        onClick={(e) => {
          if (e.target === drawer.current || (e.target as HTMLElement).closest("a")) close();
        }}
      >
        <div className="drawer-body">
          <div className="drawer-head">
            <Brand />
            <button type="button" className="drawer-close" aria-label="Close menu" onClick={close}>
              <X size={20} aria-hidden />
            </button>
          </div>
          <Links />
          {children}
        </div>
      </dialog>
    </>
  );
}
