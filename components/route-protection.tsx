"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

/** @deprecated Use useSubscription from subscription-context inside DashboardLayout */
export function useSubscriptionCheck() {
  const router = useRouter();
  const [subscription, setSubscription] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkSubscription = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) {
          router.push("/login");
          return;
        }

        const res = await fetch("/api/subscription-check", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (res.ok) {
          const data = await res.json();
          setSubscription(data);
        }
      } catch (error) {
        console.error("Subscription check error:", error);
      } finally {
        setLoading(false);
      }
    };

    checkSubscription();
  }, [router]);

  return { subscription, loading };
}

/** View-only wrapper — pages are visible; use guardAction on interactions. */
export function PremiumProtection({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
