"use client";

import { ReactNode, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Bot,
  BookOpen,
  Plug,
  MessagesSquare,
  Users,
  LifeBuoy,
  Ticket,
  Workflow,
  BarChart3,
  Gauge,
  Receipt,
  Settings,
  HelpCircle,
} from "lucide-react";
import Shell, { ShellLoading, type ShellNavSection } from "@/components/console/shell";
import { PageContainer } from "@/components/console/page";
import { getEffectiveSubscriptionPlan, useSubscription } from "@/components/subscription-context";
import { SubscriptionDisclaimerCard } from "@/components/subscription-disclaimer-card";
import { isSuperAdmin } from "@/lib/roles";
import { fetchSession, clearSessionCache } from "@/lib/client-auth";
import { toTitle } from "@/components/console/page";
import { cn } from "@/lib/utils";
import { useUsageMeter } from "@/hooks/use-usage-meter";

interface DashboardLayoutProps {
  children: ReactNode;
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  /** Custom body intro (e.g. a greeting) shown beside the actions instead of the description. */
  intro?: ReactNode;
  /** Link shown above the title. */
  backHref?: string;
  /** Badge or status next to the title. */
  meta?: ReactNode;
  /** Inbox-style pages that manage their own scrolling. */
  fullHeight?: boolean;
  /** Use the full width instead of the 1200px reading width. */
  wide?: boolean;
}

const PREMIUM_PAGES = [
  "/dashboard/chatbots",
  "/dashboard/chatbot-tickets",
  "/dashboard/training",
  "/dashboard/integrations",
  "/dashboard/conversations",
  "/dashboard/leads",
  "/dashboard/workflows",
  "/dashboard/analytics",
];

export default function DashboardLayout({
  children,
  title,
  description,
  actions,
  intro,
  backHref,
  meta,
  fullHeight = false,
  wide = false,
}: DashboardLayoutProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { subscription, loading: subscriptionLoading } = useSubscription();
  const [user, setUser] = useState<{ name?: string; email?: string } | null>(null);
  const [plugins, setPlugins] = useState({ workflows: false });

  useEffect(() => {
    let cancelled = false;

    const loadProfile = async () => {
      try {
        const res = await fetch("/api/user/profile", { credentials: "same-origin" });
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled) setUser((prev) => ({ ...prev, name: data.name || prev?.name, email: data.email || prev?.email }));
      } catch {
        /* profile is optional for the frame */
      }
    };

    fetchSession().then((session) => {
      if (cancelled) return;
      if (!session) return router.replace("/login");
      if (isSuperAdmin(session.role)) return router.replace("/super-admin");
      setUser(session as { name?: string; email?: string });
      loadProfile();
    });

    window.addEventListener("user-profile-updated", loadProfile);
    return () => {
      cancelled = true;
      window.removeEventListener("user-profile-updated", loadProfile);
    };
  }, [router]);

  useEffect(() => {
    fetch("/api/plugins/check")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => data && setPlugins(data))
      .catch(() => {});
  }, []);

  const usage = useUsageMeter(Boolean(user) && !subscriptionLoading && subscription.hasAccess);

  if (!user || subscriptionLoading) return <ShellLoading />;

  const handleLogout = async () => {
    clearSessionCache();
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
  };

  const locked = (href: string) =>
    !subscription.hasAccess && PREMIUM_PAGES.some((page) => href === page || href.startsWith(`${page}/`));

  const sections: ShellNavSection[] = [
    { items: [{ href: "/dashboard", label: "Overview", icon: LayoutDashboard }] },
    {
      label: "Build",
      items: [
        { href: "/dashboard/chatbots", label: "Chatbots", icon: Bot },
        { href: "/dashboard/training", label: "Knowledge base", icon: BookOpen },
        { href: "/dashboard/unanswered", label: "Unanswered questions", icon: HelpCircle },
        { href: "/dashboard/integrations", label: "Install & integrations", icon: Plug },
        ...(plugins.workflows ? [{ href: "/dashboard/workflows", label: "Workflows", icon: Workflow }] : []),
      ],
    },
    {
      label: "Engage",
      items: [
        { href: "/dashboard/conversations", label: "Inbox", icon: MessagesSquare },
        { href: "/dashboard/leads", label: "Leads", icon: Users },
        { href: "/dashboard/chatbot-tickets", label: "Visitor tickets", icon: Ticket },
      ],
    },
    {
      label: "Measure",
      items: [
        { href: "/dashboard/analytics", label: "Analytics", icon: BarChart3 },
        { href: "/dashboard/limits", label: "Usage", icon: Gauge },
      ],
    },
    {
      label: "Account",
      items: [
        { href: "/dashboard/settings", label: "Settings & billing", icon: Settings },
        { href: "/dashboard/invoices", label: "Invoices", icon: Receipt },
        { href: "/dashboard/tickets", label: "Help & support", icon: LifeBuoy },
        { href: "/help", label: "Help center", icon: BookOpen },
      ],
    },
  ].map((section) => ({
    ...section,
    items: section.items.map((item) => ({ ...item, tag: locked(item.href) ? "Pro" : undefined })),
  }));

  const isActive = (href: string) =>
    pathname === href || (href !== "/dashboard" && pathname.startsWith(`${href}/`));

  const planLabel = toTitle(getEffectiveSubscriptionPlan(subscription));

  return (
    <Shell
      tone="light"
      homeHref="/dashboard"
      sections={sections}
      isActive={isActive}
      user={user}
      menuItems={[
        { label: "Settings & billing", onSelect: () => router.push("/dashboard/settings") },
        { label: "Invoices", onSelect: () => router.push("/dashboard/invoices") },
        { label: "Help & support", onSelect: () => router.push("/dashboard/tickets") },
        { label: "Help center", onSelect: () => router.push("/help") },
      ]}
      onSignOut={handleLogout}
      fullHeight={fullHeight}
      page={{ title, description, actions, intro, meta, backHref }}
      topbarExtra={
        /* Plan chip: current plan + the one action that matters for it. */
        <Link
          href={subscription.hasAccess ? "/dashboard/limits" : "/dashboard/settings"}
          title={subscription.hasAccess ? "All features available" : "Choose a plan to unlock actions"}
          className={cn(
            "hidden h-9 items-center gap-2.5 rounded-full border pl-3.5 pr-1 text-sm transition-colors sm:flex",
            subscription.hasAccess
              ? "border-border hover:border-slate-300 hover:bg-muted/60"
              : "border-primary-yellow/60 bg-primary-yellow/10 hover:bg-primary-yellow/20"
          )}
        >
          <span className="font-medium">{planLabel} plan</span>
          {usage && usage.max > 0 ? (
            <span
              className={cn(
                "tabular-nums text-xs",
                usage.percentage >= 100
                  ? "font-medium text-red-700"
                  : usage.percentage >= 80
                    ? "font-medium text-amber-800"
                    : "text-muted-foreground"
              )}
              title="AI replies used this month. Greetings and handoff notices are free."
            >
              {usage.used.toLocaleString("en-IN")}/{usage.max.toLocaleString("en-IN")} AI replies
            </span>
          ) : null}
          {subscription.isTrial ? (
            <span className="rounded bg-primary-yellow/25 px-1.5 py-0.5 text-[11px] font-medium leading-none text-navy">
              Trial
            </span>
          ) : null}
          <span
            className={cn(
              "rounded-full px-3 py-1 text-xs font-medium",
              subscription.hasAccess ? "bg-muted text-foreground" : "bg-primary-yellow text-navy"
            )}
          >
            {subscription.hasAccess ? "View usage" : "Upgrade"}
          </span>
        </Link>
      }
    >
      <PageContainer fullHeight={fullHeight} wide={wide || fullHeight}>
        <SubscriptionDisclaimerCard visible={!subscription.hasAccess} message={subscription.message} />
        {fullHeight ? <div className="flex min-h-0 flex-1 flex-col">{children}</div> : children}
      </PageContainer>
    </Shell>
  );
}
