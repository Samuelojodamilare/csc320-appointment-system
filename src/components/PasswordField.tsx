"use client";

import { Eye, EyeOff } from "lucide-react";
import { useEffect, useRef, useState } from "react";

type Props = Omit<React.ComponentProps<"input">, "type" | "id"> & { id: string; label: string };

/** A labelled password input with a button that shows or hides what was typed. */
export default function PasswordField({ id, label, ...input }: Props) {
  const [shown, setShown] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  // Hide it again when the form is sent, so a password is never left on screen.
  useEffect(() => {
    const form = field.current?.form;
    const hide = () => setShown(false);
    form?.addEventListener("submit", hide);
    return () => form?.removeEventListener("submit", hide);
  }, []);
  const Icon = shown ? EyeOff : Eye;
  return (
    <>
      <label htmlFor={id}>{label}</label>
      <div className="password-field">
        <input {...input} id={id} ref={field} type={shown ? "text" : "password"} autoCapitalize="none" spellCheck={false} />
        <button type="button" aria-controls={id} aria-label={`${shown ? "Hide" : "Show"} ${label.toLowerCase()}`} onClick={() => setShown(!shown)}>
          <Icon size={20} aria-hidden />
        </button>
      </div>
    </>
  );
}
