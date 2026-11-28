import type { Metadata } from "next";
import { utilityMetadata } from "@/lib/seo";

export const metadata: Metadata = utilityMetadata("Choose a plan", "Pick a plan for your Instant Chat Support workspace.");

export default function PlansLayout({ children }: { children: React.ReactNode }) {
  return children;
}
