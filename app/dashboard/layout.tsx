import { unstable_noStore as noStore } from "next/cache";
import { DashboardSubscriptionProvider } from "@/components/subscription-context";

export const dynamic = "force-dynamic";
export const revalidate = 0;

/** Signed-in workspace. Rendered per request and never stored. */
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  noStore();
  return <DashboardSubscriptionProvider>{children}</DashboardSubscriptionProvider>;
}
