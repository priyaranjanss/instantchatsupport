"use client";

import { DashboardSubscriptionProvider } from "@/components/subscription-context";

/**
 * Keep subscription state above every dashboard page. This prevents the
 * header, Settings, limits, and page-level action guards from using different
 * snapshots of the same account.
 */
export default function DashboardRouteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DashboardSubscriptionProvider>{children}</DashboardSubscriptionProvider>;
}
