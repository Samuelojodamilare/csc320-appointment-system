import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OASMS - Online Appointment Scheduling and Management System",
  description: "Book, manage, cancel and track appointments online.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
