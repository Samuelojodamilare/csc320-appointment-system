"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * Keeps a page that depends on the time of day correct: asks the server for it
 * again as each minute starts, and when the tab is shown again. A failed
 * refresh would replace the page, so the connection is checked first.
 */
export default function LiveRefresh() {
  const router = useRouter();
  useEffect(() => {
    let timer = 0;
    const refresh = async () => {
      if (document.hidden) return;
      const reachable = await fetch("/icon.svg", { method: "HEAD", cache: "no-store" }).then((r) => r.ok, () => false);
      if (reachable) router.refresh();
    };
    const wait = () => {
      timer = window.setTimeout(() => {
        void refresh();
        wait();
      }, 60_500 - (Date.now() % 60_000));
    };
    wait();
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [router]);
  return null;
}
