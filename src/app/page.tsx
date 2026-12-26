import Link from "next/link";
import { redirect } from "next/navigation";
import Shell from "@/components/Shell";
import { getCurrentUser } from "@/lib/auth";

const FEATURES = [
  ["B", "Book online", "Pick a service, a date and a free time. The system blocks double bookings."],
  ["A", "Live availability", "Providers set weekly working hours and block days off."],
  ["C", "Cancel or reschedule", "Change plans within the cancellation window, with a reason recorded."],
  ["R", "Reminders", "Automatic in-app and email reminders 24 hours and 1 hour before."],
  ["H", "Appointment history", "Every booking keeps a full log of what happened and when."],
  ["M", "Admin control", "Manage users, settings, reports and the email outbox."],
];

export default async function Home() {
  if (await getCurrentUser()) redirect("/dashboard");
  return (
    <Shell user={null}>
      <section className="hero">
        <h1>Online Appointment Scheduling and Management System</h1>
        <p>Book appointments with service providers, see free times instantly, get reminders, and keep a full history of every visit, without queues or phone calls.</p>
        <div className="row" style={{ marginTop: 20 }}>
          <Link href="/register" className="btn">
            Create an account
          </Link>
          <Link href="/login" className="btn btn-outline">
            Log in
          </Link>
        </div>
      </section>
      <div className="grid grid-3">
        {FEATURES.map(([icon, title, text]) => (
          <div className="feature" key={title}>
            <div className="feature-icon">{icon}</div>
            <h3>{title}</h3>
            <p className="muted small">{text}</p>
          </div>
        ))}
      </div>
    </Shell>
  );
}
