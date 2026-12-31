"use client";

import { useFormStatus } from "react-dom";

/** Submit button that shows progress, keeps its width and blocks double submission. */
export default function SubmitButton({ className = "btn", children }: { className?: string; children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button className={`${className} ${pending ? "btn-pending" : ""}`} type="submit" disabled={pending} aria-busy={pending}>
      <span className="btn-label">{children}</span>
      <span className="sr-only" role="status">
        {pending ? "Please wait" : ""}
      </span>
    </button>
  );
}
