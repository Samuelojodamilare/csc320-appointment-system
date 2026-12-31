import { Activity, CalendarCheck, GraduationCap, HeartHandshake, Laptop, Scale, Scissors, Stethoscope, WalletCards, Wrench, type LucideIcon } from "lucide-react";

// The first match wins, so more specific words come first.
export type Hue = "lavender" | "peach" | "mint" | "periwinkle";

// Each kind of service keeps one colour wherever it appears.
const ICONS: [RegExp, LucideIcon, Hue][] = [
  [/fitness|physio|gym|sport/, Activity, "peach"],
  [/counsel|therap|mental|support group/, HeartHandshake, "mint"],
  [/course|academic|advis|tutor|study|career/, GraduationCap, "periwinkle"],
  [/medical|health|doctor|clinic|nurse|dent/, Stethoscope, "lavender"],
  [/hair|barber|salon|beauty/, Scissors, "peach"],
  [/legal|law/, Scale, "periwinkle"],
  [/financ|bursary|tax|account/, WalletCards, "mint"],
  [/computer|laptop|software|\bict\b/, Laptop, "periwinkle"],
  [/repair|maintenance|install/, Wrench, "peach"],
];

/** Picks an icon and colour from the words a provider used: the name first, then the details, then a calendar. */
export function lookFor(name: string, details = ""): { icon: LucideIcon; hue: Hue } {
  for (const text of [name, details]) {
    const match = ICONS.find(([pattern]) => pattern.test(text.toLowerCase()));
    if (match) return { icon: match[1], hue: match[2] };
  }
  return { icon: CalendarCheck, hue: "lavender" };
}
