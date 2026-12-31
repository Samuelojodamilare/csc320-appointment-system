"use client";

import { useEffect, useRef } from "react";

/**
 * Fades its children in, one after another, when they scroll into view.
 * Content is visible in the HTML and is only held back once this script knows it
 * can reveal it, so nothing is lost without JavaScript or with reduced motion.
 */
export default function Reveal({ as: Tag = "div", className, children }: { as?: "div" | "ul" | "ol"; className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < innerHeight * 0.9) return;
    el.dataset.reveal = "wait";
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        el.dataset.reveal = "in";
        observer.disconnect();
      },
      // The tall top margin also counts content already scrolled past, so a jump never leaves it hidden.
      { rootMargin: "100000px 0px -8%" },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      delete el.dataset.reveal;
    };
  }, []);
  return (
    <Tag ref={ref as React.Ref<never>} className={className}>
      {children}
    </Tag>
  );
}
