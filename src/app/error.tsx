"use client";

import Link from "next/link";

/** Shown when a page fails unexpectedly. Technical details stay in the server log. */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = error instanceof Error && "digest" in error ? String(error.digest) : "";
  return (
    <main className="container">
      <div className="card" role="alert" style={{ maxWidth: 480, margin: "60px auto", textAlign: "center" }}>
        <h1>Something went wrong</h1>
        <p className="muted">We could not load this page. If you were saving something, check whether it was saved before trying again.</p>
        <div className="row" style={{ justifyContent: "center" }}>
          <button className="btn" type="button" onClick={() => retry()}>
            Try again
          </button>
          <Link href="/" className="btn btn-outline">
            Go to the home page
          </Link>
        </div>
        {digest && (
          <p className="muted small" style={{ marginTop: 14 }}>
            Error reference: <span className="mono">{digest}</span>
          </p>
        )}
      </div>
    </main>
  );
}
