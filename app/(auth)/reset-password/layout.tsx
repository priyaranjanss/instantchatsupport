import type { Metadata } from "next";
import { utilityMetadata } from "@/lib/seo";

export const metadata: Metadata = utilityMetadata("Reset password", "Set a new password for your Instant Chat Support account.");

export default function ResetPasswordLayout({ children }: { children: React.ReactNode }) {
  return children;
}
