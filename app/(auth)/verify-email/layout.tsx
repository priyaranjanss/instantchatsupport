import type { Metadata } from "next";
import { utilityMetadata } from "@/lib/seo";

export const metadata: Metadata = utilityMetadata("Resend confirmation", "Resend the confirmation email for your Instant Chat Support account.");

export default function VerifyEmailLayout({ children }: { children: React.ReactNode }) {
  return children;
}
