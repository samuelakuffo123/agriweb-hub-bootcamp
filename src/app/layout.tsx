import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Git Boot Camp Platform",
  description: "Manage boot camp assignments, GitHub repositories, submissions, and grading.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body>{children}</body>
    </html>
  );
}
