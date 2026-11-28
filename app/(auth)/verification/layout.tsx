import type { Metadata } from "next";
import { utilityMetadata } from "@/lib/seo";

export const metadata: Metadata = utilityMetadata("Confirm email", "Confirm the email address for your Instant Chat Support account.");

export default function VerificationLayout({ children }: { children: React.ReactNode }) {
  return children;
}
