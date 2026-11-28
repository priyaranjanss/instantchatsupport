import type { Metadata } from "next";
import { utilityMetadata } from "@/lib/seo";
import { unstable_noStore as noStore } from "next/cache";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = utilityMetadata("Admin", "Admin for Instant Chat Support.");

/** Platform admin. Rendered per request and never stored. */
export default function SuperAdminLayout({ children }: { children: React.ReactNode }) {
  noStore();
  return children;
}
