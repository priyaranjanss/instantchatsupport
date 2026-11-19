import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Resend confirmation · Instant Chat Support",
  description: "Send a new Instant Chat Support email confirmation link.",
};

export default function VerifyEmailLayout({ children }: { children: React.ReactNode }) {
  return children;
}
