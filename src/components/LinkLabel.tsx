"use client";

import { ArrowRight, LoaderCircle } from "lucide-react";
import { useLinkStatus } from "next/link";

/** Text and arrow for a call-to-action link; the arrow becomes a spinner while the next page loads. */
export default function LinkLabel({ children }: { children: React.ReactNode }) {
  const { pending } = useLinkStatus();
  return (
    <>
      {children}
      {pending ? <LoaderCircle size={18} className="spinner" aria-hidden /> : <ArrowRight size={18} className="arrow" aria-hidden />}
      <span className="sr-only" role="status">
        {pending ? "Loading" : ""}
      </span>
    </>
  );
}
