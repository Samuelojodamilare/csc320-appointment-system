"use client";

import { Bell, ChevronDown, LogOut, UserRound } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { logoutAction } from "@/app/actions";
import { initials } from "@/lib/initials";

interface Props {
  name: string;
  email: string;
  role: string;
  unread: number;
}

/** Desktop account menu for every role. Small screens show the same actions in SiteMenu. */
export default function AccountMenu({ name, email, role, unread }: Props) {
  // Which item takes focus when the menu opens; null means closed.
  const [open, setOpen] = useState<"first" | "last" | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const items = () => [...(root.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
  const close = () => {
    setOpen(null);
    trigger.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    items().at(open === "first" ? 0 : -1)?.focus();
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(null);
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open) {
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      e.preventDefault();
      setOpen(e.key === "ArrowDown" ? "first" : "last");
      return;
    }
    if (e.key === "Escape") return close();
    const list = items();
    const at = list.indexOf(document.activeElement as HTMLElement);
    const next = { ArrowDown: at + 1, ArrowUp: at < 0 ? -1 : at - 1, Home: 0, End: -1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    list.at(next % list.length)?.focus();
  };

  return (
    <div
      ref={root}
      className="account"
      onKeyDown={onKeyDown}
      onBlur={(e) => {
        if (e.relatedTarget && !root.current?.contains(e.relatedTarget)) setOpen(null);
      }}
    >
      <button ref={trigger} type="button" className="account-toggle" aria-haspopup="menu" aria-expanded={open !== null} aria-controls="account-menu" onClick={() => setOpen(open ? null : "first")}>
        <span className="avatar" aria-hidden>
          {initials(name)}
          {unread > 0 && <span className="avatar-dot" />}
        </span>
        <span className="account-name">{name}</span>
        <span className="sr-only">, account menu{unread > 0 && `, ${unread} unread notifications`}</span>
        <ChevronDown size={18} aria-hidden />
      </button>
      <div className={`account-panel ${open ? "open" : ""}`}>
        <div className="account-who">
          <strong>{name}</strong>
          <span>{email}</span>
          <span className="role-chip">{role}</span>
        </div>
        <div id="account-menu" role="menu" aria-label="Account">
          <Link href="/profile" role="menuitem" tabIndex={-1} className="account-item" onClick={close}>
            <UserRound size={18} aria-hidden />
            My profile
          </Link>
          <Link href="/notifications" role="menuitem" tabIndex={-1} className="account-item" onClick={close}>
            <Bell size={18} aria-hidden />
            Notifications
            {unread > 0 && (
              <span className="count">
                {unread}
                <span className="sr-only"> unread</span>
              </span>
            )}
          </Link>
          <div role="separator" className="account-divider" />
          <form action={logoutAction} role="none">
            <button type="submit" role="menuitem" tabIndex={-1} className="account-item account-danger" onClick={close}>
              <LogOut size={18} aria-hidden />
              Log out
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
