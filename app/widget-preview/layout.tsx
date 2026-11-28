import type { Metadata } from "next";
import { utilityMetadata } from "@/lib/seo";
import { unstable_noStore as noStore } from "next/cache";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = utilityMetadata("Widget preview", "Widget preview for Instant Chat Support.");

export default function WidgetPreviewLayout({ children }: { children: React.ReactNode }) {
  noStore();
  return children;
}
