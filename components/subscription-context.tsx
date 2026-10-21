"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { confirmDialog } from "@/components/ui/app-dialog";

export type SubscriptionState = {
  plan: string | null;
  /** The plan stored on the subscription record, even if access has ended. */
  billingPlan?: string | null;
  /** The plan whose entitlements are currently available to the account. */
  effectivePlan?: string | null;
  status: string | null;
  hasAccess: boolean;
  isExpired?: boolean;
  hasRealPayment?: boolean;
  isTrial?: boolean;
  currentPeriodEnd?: string | Date | null;
  message?: string;
};

type SubscriptionContextValue = {
  subscription: SubscriptionState;
  loading: boolean;
  refreshSubscription: () => Promise<void>;
  /** Run an action only when the user has an active subscription. */
  guardAction: (
    action: () => void | Promise<void>,
    options?: { message?: string; redirectTo?: string }
  ) => void | Promise<void>;
};

const defaultSubscription: SubscriptionState = {
  plan: "FREE",
  billingPlan: "FREE",
  effectivePlan: "FREE",
  status: "NONE",
  hasAccess: false,
};

/**
 * Resolve the plan that should be used for UI entitlements and active-plan
 * indicators. `plan` is retained for API compatibility, while
 * `effectivePlan` is authoritative whenever the API provides it.
 */
export function getEffectiveSubscriptionPlan(
  subscription: Pick<SubscriptionState, "plan" | "effectivePlan" | "hasAccess">
): string {
  if (!subscription.hasAccess) return "FREE";
  return subscription.effectivePlan || subscription.plan || "FREE";
}

const SubscriptionContext = createContext<SubscriptionContextValue | null>(null);

export function SubscriptionProvider({
  children,
  subscription,
  loading = false,
  refreshSubscription,
}: {
  children: ReactNode;
  subscription: SubscriptionState;
  loading?: boolean;
  refreshSubscription: () => Promise<void>;
}) {
  const router = useRouter();

  const guardAction = useCallback(
    async (
      action: () => void | Promise<void>,
      options?: { message?: string; redirectTo?: string }
    ) => {
      if (loading) return;

      if (!subscription.hasAccess) {
        const message =
          options?.message ||
          subscription.message ||
          "An active subscription is required to use this feature. Upgrade your plan to continue.";
        const shouldUpgrade = await confirmDialog({
          title: "Upgrade required",
          description: message,
          confirmText: "Go to billing",
          cancelText: "Not now",
        });
        if (shouldUpgrade) {
          router.push(options?.redirectTo || "/dashboard/settings");
        }
        return;
      }

      await action();
    },
    [loading, router, subscription.hasAccess, subscription.message]
  );

  const value = useMemo(
    () => ({
      subscription,
      loading,
      refreshSubscription,
      guardAction,
    }),
    [subscription, loading, refreshSubscription, guardAction]
  );

  return (
    <SubscriptionContext.Provider value={value}>
      {children}
    </SubscriptionContext.Provider>
  );
}

/**
 * Dashboard-scoped provider. It lives above dashboard pages so every page,
 * including Settings, reads the same server snapshot instead of maintaining
 * separate subscription fetches.
 */
export function DashboardSubscriptionProvider({ children }: { children: ReactNode }) {
  const [subscription, setSubscription] = useState<SubscriptionState>(defaultSubscription);
  const [loading, setLoading] = useState(true);

  const refreshSubscription = useCallback(async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        setLoading(false);
        return;
      }

      const response = await fetch("/api/subscription-check", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        setSubscription(await response.json());
      }
    } catch (error) {
      console.error("Subscription check error:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSubscription();
  }, [refreshSubscription]);

  return (
    <SubscriptionProvider
      subscription={subscription}
      loading={loading}
      refreshSubscription={refreshSubscription}
    >
      {children}
    </SubscriptionProvider>
  );
}

export function useSubscription() {
  const context = useContext(SubscriptionContext);
  if (!context) {
    return {
      subscription: defaultSubscription,
      loading: false,
      refreshSubscription: async () => {},
      guardAction: (
        action: () => void | Promise<void>,
        _options?: { message?: string; redirectTo?: string }
      ) => action(),
    };
  }
  return context;
}

export function useRequireSubscription() {
  const { subscription, loading, refreshSubscription, guardAction } = useSubscription();
  return {
    hasAccess: subscription.hasAccess,
    loading,
    refreshSubscription,
    guardAction,
  };
}
