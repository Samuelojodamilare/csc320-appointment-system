import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import "./pager.css";

interface Props {
  page: number;
  size: number;
  total: number;
  /** What is being counted, such as "appointments". */
  what: string;
  /** Address of another page; it must keep the search and filters. */
  href: (page: number) => string;
}

/** Says which records are shown and moves between pages of a list. */
export default function Pager({ page, size, total, what, href }: Props) {
  const pages = Math.ceil(total / size);
  if (total === 0) return null;
  const range = `${(page - 1) * size + 1} to ${Math.min(page * size, total)}`;
  return (
    <div className="pager">
      <p>
        Showing {range} of {total} {what}
      </p>
      {pages > 1 && (
        <nav aria-label="Pages">
          {page > 1 ? (
            <Link href={href(page - 1)} className="btn btn-outline" rel="prev">
              <ChevronLeft size={18} aria-hidden />
              Previous
            </Link>
          ) : (
            <span className="btn btn-outline" aria-disabled="true">
              <ChevronLeft size={18} aria-hidden />
              Previous
            </span>
          )}
          <span aria-current="page">
            Page {page} of {pages}
          </span>
          {page < pages ? (
            <Link href={href(page + 1)} className="btn btn-outline" rel="next">
              Next
              <ChevronRight size={18} aria-hidden />
            </Link>
          ) : (
            <span className="btn btn-outline" aria-disabled="true">
              Next
              <ChevronRight size={18} aria-hidden />
            </span>
          )}
        </nav>
      )}
    </div>
  );
}
