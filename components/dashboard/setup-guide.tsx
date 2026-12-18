"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/console/page";
import { alertDialog } from "@/components/ui/app-dialog";

const STEPS = [
  {
    title: "Create your chatbot",
    body: "Give it a name and your website address.",
    href: "/dashboard/chatbots",
    cta: "Create chatbot",
  },
  {
    title: "Teach it your business",
    body: "Add your website pages, PDFs or FAQs. It answers only from these.",
    href: "/dashboard/training",
    cta: "Add content",
  },
  {
    title: "Put it on your website",
    body: "Copy one script tag, or install the WordPress plugin.",
    href: "/dashboard/integrations",
    cta: "Install",
  },
];

type SubscriptionInfo = {
  effectivePlan?: string;
  hasAccess?: boolean;
  trialUsed?: boolean;
};

/**
 * Shown on the dashboard until the workspace has a chatbot, so a new account
 * knows the three steps to a working bot and can start the paid trial in one click.
 */
export default function SetupGuide() {
  const [info, setInfo] = useState<SubscriptionInfo | null>(null);
  const [trialEnabled, setTrialEnabled] = useState(false);
  const [trialDays, setTrialDays] = useState(14);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/subscription-check", { credentials: "same-origin" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (!cancelled && data) setInfo(data);
      })
      .catch(() => {});
    fetch("/api/site-settings")
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        setTrialEnabled(data.trialEnabled ?? true);
        setTrialDays(data.trialDays ?? 14);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const canStartTrial =
    trialEnabled && trialDays > 0 && info !== null && !info.trialUsed && (info.effectivePlan ?? "FREE") === "FREE";

  const startTrial = async () => {
    setStarting(true);
    try {
      const res = await fetch("/api/user/subscription/start-trial", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: "PROFESSIONAL" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not start the free trial.");
      window.location.reload();
    } catch (error: any) {
      setStarting(false);
      void alertDialog({
        title: "Trial unavailable",
        description: error?.message || "Could not start the free trial.",
        tone: "error",
      });
    }
  };

  return (
    <Panel
      title="Get your chatbot live in 3 steps"
      description="Do these three and visitors on your site can start chatting with your bot."
    >
      <ol className="grid gap-3 md:grid-cols-3">
        {STEPS.map((step, index) => (
          <li key={step.title} className="flex flex-col rounded-lg border border-border p-4">
            <span className="grid h-6 w-6 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
              {index + 1}
            </span>
            <p className="mt-3 text-sm font-medium">{step.title}</p>
            <p className="mt-1 flex-1 text-sm text-muted-foreground">{step.body}</p>
            <Button asChild variant={index === 0 ? "default" : "outline"} size="sm" className="mt-3 self-start">
              <Link href={step.href}>
                {step.cta}
                <ArrowRight className="ml-1 h-3.5 w-3.5" />
              </Link>
            </Button>
          </li>
        ))}
      </ol>
      <div className="mt-4 flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          Stuck? Email{" "}
          <a href="mailto:support@instantchatsupport.com" className="font-medium text-primary hover:underline">
            support@instantchatsupport.com
          </a>{" "}
          and we&apos;ll help you set it up.
        </p>
        {canStartTrial ? (
          <Button variant="outline" size="sm" onClick={startTrial} disabled={starting}>
            {starting ? "Starting trial…" : `Try Professional free for ${trialDays} days, no card`}
          </Button>
        ) : null}
      </div>
    </Panel>
  );
}
