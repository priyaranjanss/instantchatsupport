"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";

export type SubscriptionState = {
  plan: string | null;
  status: string | null;
  hasAccess: boolean;
  isExpired?: boolean;
  hasRealPayment?: boolean;
  isTrial?: boolean;
  isDemoAccount?: boolean;
  message?: string;
};

type SubscriptionContextValue = {
  subscription: SubscriptionState;
  loading: boolean;
  /** Run an action only when the user has an active subscription. */
  guardAction: (
    action: () => void | Promise<void>,
    options?: { message?: string; redirectTo?: string }
  ) => void | Promise<void>;
};

const defaultSubscription: SubscriptionState = {
  plan: "FREE",
  status: "NONE",
  hasAccess: false,
};

const SubscriptionContext = createContext<SubscriptionContextValue | null>(null);

export function SubscriptionProvider({
  children,
  subscription,
  loading = false,
}: {
  children: ReactNode;
  subscription: SubscriptionState;
  loading?: boolean;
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
        const shouldUpgrade = window.confirm(`${message}\n\nGo to billing settings now?`);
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
      guardAction,
    }),
    [subscription, loading, guardAction]
  );

  return (
    <SubscriptionContext.Provider value={value}>
      {children}
    </SubscriptionContext.Provider>
  );
}

export function useSubscription() {
  const context = useContext(SubscriptionContext);
  if (!context) {
    return {
      subscription: defaultSubscription,
      loading: false,
      guardAction: (
        action: () => void | Promise<void>,
        _options?: { message?: string; redirectTo?: string }
      ) => action(),
    };
  }
  return context;
}

export function useRequireSubscription() {
  const { subscription, loading, guardAction } = useSubscription();
  return {
    hasAccess: subscription.hasAccess,
    loading,
    guardAction,
  };
}
