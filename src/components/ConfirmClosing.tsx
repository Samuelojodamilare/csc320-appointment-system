"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import SubmitButton from "@/components/SubmitButton";
import "./outcome.css";

interface Props {
  action: (form: FormData) => Promise<never>;
  title: string;
  /** Where the affected appointments are, such as "on this day". */
  where: string;
  confirmLabel: string;
  /** Values the action needs again, sent as hidden fields. */
  fields: Record<string, string>;
  appointments: { id: number; when: string; client: string; service: string }[];
  /** The page without the question. */
  back: string;
}

const SHOWN = 5;

/** Asks before closing time that has confirmed appointments. Without JavaScript it is shown in the page. */
export default function ConfirmClosing({ action, title, where, confirmLabel, fields, appointments, back }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const safe = useRef<HTMLAnchorElement>(null);
  const router = useRouter();
  useEffect(() => {
    const el = dialog.current!;
    el.removeAttribute("open");
    el.showModal();
    safe.current?.focus();
  }, []);
  const n = appointments.length;
  const leave = () => router.replace(back, { scroll: false });
  return (
    <dialog ref={dialog} open className="outcome" aria-labelledby="closing-title" aria-describedby="closing-detail" onCancel={leave} onClick={(e) => e.target === dialog.current && leave()}>
      <form action={action} className="outcome-body">
        {Object.entries(fields).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}
        <input type="hidden" name="seen" value={appointments.map((a) => a.id).join(",")} />
        <h2 id="closing-title">{title}</h2>
        <div id="closing-detail">
          <p>
            <strong>
              {n} confirmed appointment{n === 1 ? " is" : "s are"} booked {where}.
            </strong>{" "}
            {n === 1 ? "It" : "They"} will not be cancelled or changed. {n === 1 ? "It stays" : "They stay"} booked until you reschedule or cancel {n === 1 ? "it" : "each one"}. New bookings will stop.
          </p>
          <ul className="outcome-list">
            {appointments.slice(0, SHOWN).map((a) => (
              <li key={a.id}>
                <strong>{a.when}</strong>
                <span>
                  {a.client}, {a.service}
                </span>
              </li>
            ))}
            {n > SHOWN && <li>and {n - SHOWN} more</li>}
          </ul>
        </div>
        <div className="outcome-actions">
          <Link ref={safe} href={back} replace scroll={false} className="btn btn-outline">
            Go back
          </Link>
          <SubmitButton>{confirmLabel}</SubmitButton>
        </div>
      </form>
    </dialog>
  );
}
