"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";

const STEPS = ["Service", "Date and time", "Review"];

/** Progress through booking. Finished steps link back. */
export function BookingSteps({ current, links }: { current: 1 | 2 | 3; links: string[] }) {
  return (
    <ol className="booking-steps" aria-label="Booking steps">
      {STEPS.map((name, i) => {
        const step = i + 1;
        const done = step < current;
        const body = (
          <>
            <span className="step-dot">{done ? <Check size={16} strokeWidth={2.5} aria-hidden /> : step}</span>
            {name}
            {done && <span className="sr-only"> (done, go back)</span>}
          </>
        );
        return (
          <li key={name} className={done ? "done" : undefined} aria-current={step === current ? "step" : undefined}>
            {done ? <Link href={links[i]}>{body}</Link> : <span>{body}</span>}
          </li>
        );
      })}
    </ol>
  );
}

let opened = false;

/** Step title. Takes focus when the step changes, so keyboard and screen reader users follow along. */
export function StepTitle({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (opened) ref.current?.focus({ preventScroll: true });
    opened = true;
  }, []);
  return (
    <h1 ref={ref} tabIndex={-1}>
      {children}
    </h1>
  );
}
