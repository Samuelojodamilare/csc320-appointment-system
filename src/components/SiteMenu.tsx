"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export interface NavLink {
  href: string;
  label: string;
}

/** Main navigation. On small screens it folds behind a labelled Menu button. */
export default function SiteMenu({ links, unread = 0, children }: { links: NavLink[]; unread?: number; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const toggle = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    };
    const onPointer = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!panel.current?.contains(target) && !toggle.current?.contains(target)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  return (
    <>
      <button ref={toggle} type="button" className="menu-toggle" aria-expanded={open} aria-controls="site-menu" onClick={() => setOpen(!open)}>
        <span className="menu-icon" key={String(open)}>
          {open ? <X size={18} aria-hidden /> : <Menu size={18} aria-hidden />}
        </span>
        {open ? "Close" : "Menu"}
        {!open && unread > 0 && (
          <span className="count" aria-label={`${unread} unread notifications`}>
            {unread}
          </span>
        )}
      </button>
      <div
        ref={panel}
        id="site-menu"
        className={`menu-panel ${open ? "open" : ""}`}
        onClick={(e) => {
          if ((e.target as HTMLElement).closest("a")) setOpen(false);
        }}
      >
        <nav className="nav" aria-label="Main">
          {links.map((l) => (
            <Link key={l.href} href={l.href} aria-current={l.href === pathname ? "page" : undefined}>
              {l.label}
            </Link>
          ))}
        </nav>
        {children}
      </div>
    </>
  );
}
