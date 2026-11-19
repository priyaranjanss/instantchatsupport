import type { Metadata } from "next";
import { unstable_noStore as noStore } from "next/cache";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Track a ticket · Instant Chat Support",
  description: "Look up a support ticket with your name, email, and ticket access code.",
};

export default function MyTicketsLayout({ children }: { children: React.ReactNode }) {
  noStore();
  return children;
}
