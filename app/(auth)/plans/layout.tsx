import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Choose a plan · Instant Chat Support",
  description: "Pick a Free, Starter, Professional, or Enterprise plan for your workspace.",
};

export default function PlansLayout({ children }: { children: React.ReactNode }) {
  return children;
}
