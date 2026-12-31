import { Activity, CalendarCheck, GraduationCap, HeartHandshake, Laptop, Scale, Scissors, Stethoscope, WalletCards, Wrench, type LucideIcon } from "lucide-react";

// The first match wins, so more specific words come first.
const ICONS: [RegExp, LucideIcon][] = [
  [/fitness|physio|gym|sport/, Activity],
  [/counsel|therap|mental|support group/, HeartHandshake],
  [/course|academic|advis|tutor|study|career/, GraduationCap],
  [/medical|health|doctor|clinic|nurse|dent/, Stethoscope],
  [/hair|barber|salon|beauty/, Scissors],
  [/legal|law/, Scale],
  [/financ|bursary|tax|account/, WalletCards],
  [/computer|laptop|software|\bict\b/, Laptop],
  [/repair|maintenance|install/, Wrench],
];

/** Picks an icon from the words a provider used: the name first, then the details, then a calendar. */
export function iconFor(name: string, details = ""): LucideIcon {
  for (const text of [name, details]) {
    const match = ICONS.find(([pattern]) => pattern.test(text.toLowerCase()));
    if (match) return match[1];
  }
  return CalendarCheck;
}
