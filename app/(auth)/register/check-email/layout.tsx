import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Check your email · Instant Chat Support",
  robots: { index: false },
};

export default function CheckEmailLayout({ children }: { children: React.ReactNode }) {
  return children;
}
