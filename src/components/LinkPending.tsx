"use client";

import { useLinkStatus } from "next/link";
import { createContext, useContext, useEffect } from "react";

/** Lets a parent know that one of its links is loading; +1 when it starts, -1 when it ends. */
export const PendingLinks = createContext<(change: 1 | -1) => void>(() => {});

/** Marks a link while its page loads; the style is up to the link. */
export default function LinkPending() {
  const { pending } = useLinkStatus();
  const report = useContext(PendingLinks);
  useEffect(() => {
    if (!pending) return;
    report(1);
    return () => report(-1);
  }, [pending, report]);
  return <span className={pending ? "is-pending" : undefined} hidden />;
}
