import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Confirm email · Instant Chat Support",
  description: "Confirm your email address to finish creating your Instant Chat Support account.",
};

export default function VerificationLayout({ children }: { children: React.ReactNode }) {
  return children;
}
