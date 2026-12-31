import { BRAND } from "@/lib/brand";

/** The lowercase "temora." wordmark, read aloud as the product name. */
export default function Wordmark() {
  return (
    <span className="wordmark">
      <span aria-hidden>
        {BRAND.wordmark}
        <span className="wordmark-dot">.</span>
      </span>
      <span className="sr-only">{BRAND.name}</span>
    </span>
  );
}
