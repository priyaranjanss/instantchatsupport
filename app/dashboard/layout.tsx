import type { Metadata } from "next";
import { utilityMetadata } from "@/lib/seo";
import { unstable_noStore as noStore } from "next/cache";
import { DashboardSubscriptionProvider } from "@/components/subscription-context";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  ...utilityMetadata("Dashboard", "Dashboard for Instant Chat Support."),
  // Installable as the ICS Inbox phone app (public/inbox.webmanifest).
  manifest: "/inbox.webmanifest",
  appleWebApp: { capable: true, title: "ICS Inbox", statusBarStyle: "default" },
};

/** Signed-in workspace. Rendered per request and never stored. */
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  noStore();
  return <DashboardSubscriptionProvider>{children}</DashboardSubscriptionProvider>;
}
