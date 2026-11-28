import type { Metadata } from "next";
import { unstable_noStore as noStore } from "next/cache";
import { utilityMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = utilityMetadata("Submit a ticket", "File a support ticket with Instant Chat Support or with a business that uses the widget.");

export default function SubmitTicketLayout({ children }: { children: React.ReactNode }) {
  noStore();
  return children;
}
