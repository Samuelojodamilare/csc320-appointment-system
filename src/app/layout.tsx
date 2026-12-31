import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

// Kept in the project (SIL Open Font License) so builds work without internet.
const inter = localFont({ src: "./fonts/inter-latin.woff2", weight: "100 900", display: "swap", variable: "--font-inter" });

export const metadata: Metadata = {
  title: "OASMS - Online Appointment Scheduling and Management System",
  description: "Book, manage, cancel and track appointments online.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable} data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
