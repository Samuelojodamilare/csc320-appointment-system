import { createElement } from "react";
import { lookFor } from "@/lib/service-icons";

interface Described {
  name: string;
  specialty: string | null;
  description: string | null;
}

const look = (s: Described) => lookFor(s.name, `${s.specialty ?? ""} ${s.description ?? ""}`);

/** Class that gives an element the service's colour. */
export const serviceHue = (service: Described) => `hue-${look(service).hue}`;

export default function ServiceIcon({ service, size = 26 }: { service: Described; size?: number }) {
  return createElement(look(service).icon, { size, strokeWidth: 1.75, "aria-hidden": true });
}
