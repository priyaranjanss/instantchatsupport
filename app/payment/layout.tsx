import { unstable_noStore as noStore } from "next/cache";

export const dynamic = "force-dynamic";
export const revalidate = 0;

/** Checkout is tied to the signed-in account. */
export default function PaymentLayout({ children }: { children: React.ReactNode }) {
  noStore();
  return children;
}
