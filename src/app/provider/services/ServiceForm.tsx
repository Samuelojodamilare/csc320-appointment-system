import Link from "next/link";
import { saveServiceAction } from "@/app/actions";
import SubmitButton from "@/components/SubmitButton";
import type { Service } from "@/lib/types";
import { LIMITS } from "@/lib/validation";

/** Adds a service, or edits the one given. "typed" is what was entered before an error. */
export default function ServiceForm({ service, typed }: { service?: Service; typed: Record<string, string> }) {
  return (
    <form action={saveServiceAction} className="card service-form">
      {service && <input type="hidden" name="id" value={service.id} />}
      <label htmlFor="name">Name</label>
      <input id="name" name="name" aria-describedby={service && "name-hint"} defaultValue={typed.name ?? service?.name} minLength={LIMITS.serviceNameMin} maxLength={LIMITS.serviceName} required />
      {service && (
        <p id="name-hint" className="hint">
          Changes to the name or length apply to new bookings only. Appointments already booked keep both.
        </p>
      )}
      <label htmlFor="duration_minutes">Length in minutes</label>
      <input
        id="duration_minutes"
        name="duration_minutes"
        type="number"
        inputMode="numeric"
        min={LIMITS.serviceMinutesMin}
        max={LIMITS.serviceMinutesMax}
        step={1}
        defaultValue={typed.duration_minutes ?? service?.duration_minutes ?? 30}
        aria-describedby="length-hint"
        required
      />
      <p id="length-hint" className="hint">
        From {LIMITS.serviceMinutesMin} to {LIMITS.serviceMinutesMax} minutes.
      </p>
      <label htmlFor="description">Description (optional)</label>
      <textarea id="description" name="description" defaultValue={typed.description ?? service?.description ?? ""} maxLength={LIMITS.serviceDescription} aria-describedby="description-hint" />
      <p id="description-hint" className="hint">
        Clients see this when they choose a service. Up to {LIMITS.serviceDescription} characters.
      </p>
      <div className="form-actions">
        <Link href="/provider/services" className="btn btn-outline">
          Cancel
        </Link>
        <SubmitButton>{service ? "Save changes" : "Add service"}</SubmitButton>
      </div>
    </form>
  );
}
