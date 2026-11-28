import type { Metadata } from "next";
import { utilityMetadata } from "@/lib/seo";

export const metadata: Metadata = utilityMetadata("Forgot password", "Reset the password for your Instant Chat Support account.");

export default function ForgotPasswordLayout({ children }: { children: React.ReactNode }) {
  return children;
}
