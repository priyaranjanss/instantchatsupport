import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Track a ticket · Instant Chat Support",
  description: "Look up a support ticket with your name, email, and ticket access code.",
};

export default function MyTicketsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
