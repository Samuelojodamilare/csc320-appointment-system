import Link from "next/link";

export default function NotFound() {
  return (
    <main className="container">
      <div className="card" style={{ maxWidth: 480, margin: "60px auto", textAlign: "center" }}>
        <h1>Page not found</h1>
        <p className="muted">The page or appointment you asked for does not exist, or you do not have access to it.</p>
        <Link href="/dashboard" className="btn">
          Go to dashboard
        </Link>
      </div>
    </main>
  );
}
