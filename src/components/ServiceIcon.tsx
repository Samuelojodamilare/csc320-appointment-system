import { createElement } from "react";
import { iconFor } from "@/lib/service-icons";

export default function ServiceIcon({ name, details, size = 24 }: { name: string; details: string; size?: number }) {
  return createElement(iconFor(name, details), { size, strokeWidth: 1.75, "aria-hidden": true });
}
