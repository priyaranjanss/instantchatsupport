import { unstable_noStore as noStore } from "next/cache";

export const dynamic = "force-dynamic";
export const revalidate = 0;

/** Platform admin. Rendered per request and never stored. */
export default function SuperAdminLayout({ children }: { children: React.ReactNode }) {
  noStore();
  return children;
}
