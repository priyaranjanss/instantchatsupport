import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign in · Instant Chat Support",
  description: "Sign in to your Instant Chat Support workspace.",
};

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
