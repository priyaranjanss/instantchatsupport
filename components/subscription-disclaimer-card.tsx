"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";

const SESSION_KEY = "subscription_disclaimer_dismissed";

export const SUBSCRIPTION_DISCLAIMER_SESSION_KEY = SESSION_KEY;

type SubscriptionDisclaimerCardProps = {
  visible: boolean;
  message?: string;
};

/** Slim notice shown while the workspace has no active plan. */
export function SubscriptionDisclaimerCard({ visible, message }: SubscriptionDisclaimerCardProps) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    setShow(visible && sessionStorage.getItem(SESSION_KEY) !== "true");
  }, [visible]);

  if (!show) return null;

  const dismiss = () => {
    sessionStorage.setItem(SESSION_KEY, "true");
    setShow(false);
  };

  return (
    <div className="flex items-start gap-3 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 sm:items-center">
      <p className="min-w-0 flex-1">
        <span className="font-medium">You are browsing in preview mode.</span>{" "}
        {message ||
          "Creating chatbots, saving changes and replying to visitors need an active plan."}
      </p>
      <Link href="/dashboard/settings" className="shrink-0 font-medium underline underline-offset-4">
        See plans
      </Link>
      <button
        type="button"
        onClick={dismiss}
        aria-label="Dismiss"
        className="grid h-6 w-6 shrink-0 place-items-center rounded text-amber-700 hover:bg-amber-100"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
