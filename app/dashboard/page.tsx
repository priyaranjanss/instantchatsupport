import { redirect } from "next/navigation";
import HomeDashboard from "@/components/dashboard/home-dashboard";
import { loadDashboardHome } from "@/lib/dashboard-home.server";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const initial = await loadDashboardHome();
  if (!initial) redirect("/login?next=/dashboard");
  return <HomeDashboard initial={initial} />;
}
