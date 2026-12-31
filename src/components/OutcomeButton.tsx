"use client";

import { Check, UserX } from "lucide-react";
import { useId, useRef } from "react";
import { markAction } from "@/app/actions";
import SubmitButton from "@/components/SubmitButton";
import "./outcome.css";

interface Props {
  id: number;
  outcome: "completed" | "no_show";
  client: string;
  service: string;
  when: string;
  reference: string;
  /** Returns to the dashboard afterwards instead of the appointment. */
  fromDashboard?: boolean;
}

/** Records whether a client attended, after a dialog that names the appointment and says it is final. */
export default function OutcomeButton({ id, outcome, client, service, when, reference, fromDashboard = false }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const safe = useRef<HTMLButtonElement>(null);
  const [title, detail] = [useId(), useId()];
  const done = outcome === "completed";
  const word = done ? "completed" : "no-show";
  return (
    <>
      <button
        type="button"
        className={`btn btn-small ${done ? "" : "btn-outline"}`}
        aria-haspopup="dialog"
        aria-label={`Mark ${client}, ${when}, as ${word}`}
        onClick={() => {
          dialog.current?.showModal();
          safe.current?.focus();
        }}
      >
        {done ? <Check size={16} aria-hidden /> : <UserX size={16} aria-hidden />}
        {done ? "Completed" : "No-show"}
      </button>
      <dialog ref={dialog} className="outcome" aria-labelledby={title} aria-describedby={detail} onClick={(e) => e.target === dialog.current && dialog.current.close()}>
        <form action={markAction} className="outcome-body">
          <input type="hidden" name="appointment_id" value={id} />
          <input type="hidden" name="outcome" value={outcome} />
          {fromDashboard && <input type="hidden" name="from" value="dashboard" />}
          <h2 id={title}>Mark as {word}?</h2>
          <div id={detail}>
            <dl>
              <dt>Client</dt>
              <dd>{client}</dd>
              <dt>Service</dt>
              <dd>{service}</dd>
              <dt>When</dt>
              <dd>{when}</dd>
              <dt>Reference</dt>
              <dd className="mono">{reference}</dd>
            </dl>
            <p>
              <strong>This is final.</strong> The outcome cannot be changed or undone afterwards.
              {done && ` ${client} will get a notification.`}
            </p>
          </div>
          <div className="outcome-actions">
            <button ref={safe} type="button" className="btn btn-outline" onClick={() => dialog.current?.close()}>
              Go back
            </button>
            <SubmitButton className={`btn ${done ? "" : "btn-danger"}`}>Mark {word}</SubmitButton>
          </div>
        </form>
      </dialog>
    </>
  );
}
