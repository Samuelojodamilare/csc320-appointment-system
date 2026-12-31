import { ArrowUpRight, type LucideIcon } from "lucide-react";
import Link from "next/link";

interface Props {
  icon: LucideIcon;
  hue: string;
  value: number;
  label: string;
  /** What the number counts, when the label alone does not say. */
  hint?: string;
  href?: string;
  /** Position in the entrance sequence. */
  i: number;
}

/** One count on a dashboard. With "href" the whole card opens the matching page. */
export default function Tally({ icon: Icon, hue, value, label, hint, href, i }: Props) {
  const content = (
    <>
      <span className="tally-icon">
        <Icon size={24} strokeWidth={1.75} aria-hidden />
      </span>
      <span className="tally-value">{value}</span> <span className="tally-label">{label}</span>
      {hint && <span className="tally-hint"> {hint}</span>}
      {href && <ArrowUpRight size={20} className="tally-arrow" aria-hidden />}
    </>
  );
  return (
    <li className={`rise hue-${hue}`} style={{ "--i": i } as React.CSSProperties}>
      {href ? (
        <Link href={href} className="tally">
          {content}
        </Link>
      ) : (
        <div className="tally">{content}</div>
      )}
    </li>
  );
}
