import { unstable_noStore as noStore } from "next/cache";
import AuthReturnHistory from "@/components/auth/auth-return-history";

export const dynamic = "force-dynamic";
export const revalidate = 0;

/** Auth screens read the query string and must not be stored as shared HTML. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  noStore();
  return (
    <>
      <AuthReturnHistory />
      {children}
    </>
  );
}
