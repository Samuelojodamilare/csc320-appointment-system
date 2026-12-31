"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/** A row that scrolls sideways when it does not fit, with fading edges and buttons that say so. */
export default function ScrollRow({ label, children }: { label: string; children: React.ReactNode }) {
  const row = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState({ left: false, right: false });
  useEffect(() => {
    const el = row.current!;
    const measure = () => setMore({ left: el.scrollLeft > 4, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 });
    const chosen = el.querySelector<HTMLElement>('[aria-current="true"]');
    if (chosen) el.scrollLeft = chosen.offsetLeft - (el.clientWidth - chosen.offsetWidth) / 2;
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    el.addEventListener("scroll", measure, { passive: true });
    return () => {
      watch.disconnect();
      el.removeEventListener("scroll", measure);
    };
  }, []);
  const move = (direction: 1 | -1) => row.current?.scrollBy({ left: direction * row.current.clientWidth * 0.75, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  return (
    <div className={`scroll-row ${more.left ? "more-left" : ""} ${more.right ? "more-right" : ""}`}>
      <div ref={row} className="scroll-track">
        {children}
      </div>
      {(more.left || more.right) && (
        <div className="scroll-buttons">
          <button type="button" aria-label={`Earlier ${label}`} disabled={!more.left} onClick={() => move(-1)}>
            <ChevronLeft size={20} aria-hidden />
          </button>
          <span aria-hidden>Swipe for more {label}</span>
          <button type="button" aria-label={`Later ${label}`} disabled={!more.right} onClick={() => move(1)}>
            <ChevronRight size={20} aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
}
