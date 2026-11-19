import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Forgot password · Instant Chat Support",
  description: "Request a link to reset your Instant Chat Support password.",
};

export default function ForgotPasswordLayout({ children }: { children: React.ReactNode }) {
  return children;
}
