"use client";

import { ReactNode, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  MessageSquare,
  LayoutDashboard,
  Bot,
  MessageCircle,
  BarChart3,
  Settings,
  LogOut,
  CreditCard,
  UserCheck,
  Gauge,
  Ticket,
  GraduationCap,
  Zap,
  HelpCircle,
  Menu,
  ArrowLeft,
  ChevronDown,
  Package,
} from "lucide-react";
import NotificationDropdown from "@/components/notification-dropdown";
import Image from "next/image";
import { useSiteSettings } from "@/components/site-settings-provider";
import PlanLimitsBanner from "@/components/plan-limits-banner";
import { SubscriptionProvider } from "@/components/subscription-context";
import { SubscriptionDisclaimerCard } from "@/components/subscription-disclaimer-card";
import { isDemoEmail } from "@/lib/demo-credentials";
import { isSuperAdmin } from "@/lib/roles";

interface DashboardLayoutProps {
  children: ReactNode;
  title?: ReactNode;
  description?: string;
  actions?: ReactNode;
}

export default function DashboardLayout({
  children,
  title,
  description,
  actions,
}: DashboardLayoutProps) {
  const router = useRouter();
  const { settings: siteSettings } = useSiteSettings();
  const pathname = usePathname();
  const [user, setUser] = useState<any>(null);
  const [subscription, setSubscription] = useState<any>({
    plan: "FREE",
    status: "NONE",
    hasAccess: false,
  });
  const [loading, setLoading] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(true);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  useEffect(() => {
    const mobile = window.innerWidth < 768;
    setIsMobile(mobile);
    setMobileSidebarOpen(!mobile);
  }, []);

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      setMobileSidebarOpen(!mobile);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.replace("/login");
      return;
    }

    try {
      const payload = JSON.parse(atob(token.split(".")[1]));
      if (payload.exp && payload.exp * 1000 < Date.now()) {
        localStorage.removeItem("token");
        router.replace("/login");
        return;
      }
      if (isSuperAdmin(payload.role)) {
        router.replace("/super-admin");
        return;
      }
      setUser(payload);
      fetchSubscription();
    } catch (error) {
      console.error("Token decode error:", error);
      localStorage.removeItem("token");
      router.replace("/login");
    }
  }, [router]);

  useEffect(() => {
    if (window.innerWidth < 768) setMobileSidebarOpen(false);
    else setMobileSidebarOpen(true);
  }, [pathname]);

  const fetchSubscription = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("/api/subscription-check", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setSubscription(await res.json());
      }
    } catch (error) {
      console.error("Fetch subscription error:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    localStorage.removeItem("token");
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
  };

  const navSections = [
    {
      label: "Main",
      items: [{ href: "/dashboard", label: "Dashboard", icon: LayoutDashboard }],
    },
    {
      label: "Chatbots",
      items: [
        { href: "/dashboard/chatbots", label: "Chatbots", icon: Bot },
        { href: "/dashboard/training", label: "Knowledge Base", icon: GraduationCap },
        { href: "/dashboard/integrations", label: "Integrations", icon: Package },
      ],
    },
    {
      label: "Inbox",
      items: [
        { href: "/dashboard/conversations", label: "Conversations", icon: MessageCircle },
        { href: "/dashboard/leads", label: "Leads", icon: UserCheck },
        { href: "/dashboard/chatbot-tickets", label: "Tickets", icon: Ticket },
      ],
    },
    {
      label: "Automation",
      items: [{ href: "/dashboard/workflows", label: "Workflows", icon: Zap, plugin: "workflows" as const }],
    },
    {
      label: "Insights",
      items: [
        { href: "/dashboard/analytics", label: "Analytics", icon: BarChart3 },
        { href: "/dashboard/limits", label: "Limits", icon: Gauge },
      ],
    },
    {
      label: "Account",
      items: [
        { href: "/dashboard/tickets", label: "Support", icon: HelpCircle },
        { href: "/dashboard/settings", label: "Settings", icon: Settings },
      ],
    },
  ];

  const [plugins, setPlugins] = useState({ workflows: true });

  useEffect(() => {
    fetch("/api/plugins/check")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => data && setPlugins(data))
      .catch(() => {});
  }, []);

  const premiumPages = [
    "/dashboard",
    "/dashboard/chatbots",
    "/dashboard/chatbot-tickets",
    "/dashboard/training",
    "/dashboard/integrations",
    "/dashboard/conversations",
    "/dashboard/leads",
    "/dashboard/workflows",
    "/dashboard/analytics",
    "/dashboard/limits",
  ];

  const currentPageRequiresPremium = premiumPages.some(
    (page) => pathname === page || pathname.startsWith(`${page}/`)
  );

  const shouldShowDisclaimer = !subscription.hasAccess;
  // Home keeps padded overview width; all pages share the same body padding.
  const isHomePage = pathname === "/dashboard";
  const isWorkspacePage =
    pathname === "/dashboard/conversations" ||
    pathname === "/dashboard/leads" ||
    /^\/dashboard\/chatbots\/[^/]+\/tickets\/[^/]+$/.test(pathname);
  // Home keeps multi-card overview on the gray canvas.
  // Every other dashboard page uses one white body card.
  const useBodyCard = !isHomePage;
  const siteName = process.env.NEXT_PUBLIC_NAVBAR_NAME || siteSettings.siteName || "ICS";
  const planLabel = subscription.hasAccess ? subscription.plan : "Free";

  const isActive = (href: string) =>
    pathname === href || (href !== "/dashboard" && pathname.startsWith(`${href}/`));

  if (!user || loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#f4f7fb]">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-brand-blue border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="app-console relative flex h-screen overflow-hidden bg-[#f4f7fb]">
      {isMobile && mobileSidebarOpen && (
        <button
          type="button"
          className="absolute inset-0 z-40 bg-black/30 md:hidden"
          aria-label="Close sidebar"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      <aside
        className={[
          "z-50 flex w-[260px] flex-col border-r border-gray-200 bg-white transition-transform duration-300 ease-in-out",
          "fixed inset-y-0 left-0 md:static md:translate-x-0 md:shrink-0",
          mobileSidebarOpen ? "translate-x-0" : "-translate-x-full",
        ].join(" ")}
      >
        {/* Brand row — same height as top bar (h-14) */}
        <div className="flex h-14 shrink-0 items-center gap-2 border-b-2 border-slate-500/70 px-4">
          <Link href="/dashboard" className="flex min-w-0 items-center gap-2">
            {siteSettings.logoUrl ? (
              <Image
                src={siteSettings.logoUrl}
                alt={siteName}
                width={120}
                height={28}
                className="h-7 w-auto max-w-[88px] object-contain"
              />
            ) : (
              <MessageSquare className="h-6 w-6 shrink-0 text-brand-blue" />
            )}
            <span className="truncate text-sm font-semibold tracking-tight text-brand-blue">
              {siteName}
            </span>
          </Link>
          <Badge
            variant="outline"
            className="ml-auto shrink-0 border-brand-blue/25 bg-brand-blue/5 px-1.5 py-0 text-[9px] font-semibold uppercase tracking-wide text-brand-blue"
          >
            {planLabel}
          </Badge>
        </div>

        <nav className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4 space-y-5">
          {navSections.map((section) => {
            const items = section.items.filter(
              (item) => !("plugin" in item) || plugins[item.plugin as keyof typeof plugins]
            );
            if (items.length === 0) return null;

            return (
              <div key={section.label}>
                <p className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                  {section.label}
                </p>
                <div className="space-y-0.5">
                  {items.map((item) => {
                    const Icon = item.icon;
                    const active = isActive(item.href);
                    const isPremiumPage = premiumPages.some(
                      (page) => item.href === page || item.href.startsWith(`${page}/`)
                    );

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => isMobile && setMobileSidebarOpen(false)}
                        className={`group flex items-center gap-3 rounded-md px-3 py-2.5 text-[13px] font-medium transition-colors ${
                          active
                            ? "bg-brand-blue/15 text-brand-blue-dark"
                            : "text-gray-700 hover:bg-gray-100 hover:text-gray-900"
                        }`}
                      >
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            active ? "text-brand-blue" : "text-gray-400 group-hover:text-gray-600"
                          }`}
                        />
                        <span className="flex-1 truncate">{item.label}</span>
                        {isPremiumPage && !subscription.hasAccess && (
                          <span className="text-[10px] font-semibold text-brand-orange">Pro</span>
                        )}
                        {!active && section.label !== "Main" && null}
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        <div className="shrink-0 border-t border-gray-100 p-1.5">
          <div className="relative">
            <button
              type="button"
              onClick={() => setUserMenuOpen((o) => !o)}
              className="flex w-full items-center gap-3 rounded-md px-2 py-2.5 text-left transition-colors hover:bg-gray-100"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-blue/10 text-sm font-bold text-brand-blue">
                {user.email?.[0]?.toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-gray-900">
                  {user.name || user.email?.split("@")[0]}
                </p>
                <p className="truncate text-xs text-gray-500">{user.email}</p>
              </div>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-gray-400 transition-transform ${
                  userMenuOpen ? "rotate-180" : ""
                }`}
              />
            </button>
            {userMenuOpen && (
              <div className="absolute bottom-full left-0 right-0 z-50 mb-1 rounded-md border border-gray-200 bg-white p-1 shadow-lg">
                <button
                  type="button"
                  onClick={() => {
                    setUserMenuOpen(false);
                    router.push("/dashboard/settings");
                  }}
                  className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-gray-700 hover:bg-gray-100"
                >
                  <Settings className="h-4 w-4" />
                  Settings
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                >
                  <LogOut className="h-4 w-4" />
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>

      <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="relative flex h-14 shrink-0 items-center justify-between gap-3 border-b-2 border-slate-500/70 bg-white px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            {pathname.split("/").filter(Boolean).length >= 3 ? (
              <Button
                variant="ghost"
                size="icon"
                className="h-9 w-9 shrink-0 rounded-md"
                onClick={() => router.back()}
                aria-label="Go back"
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
            ) : (
              <Button
                variant="ghost"
                size="icon"
                className="h-9 w-9 shrink-0 rounded-md"
                onClick={() => setMobileSidebarOpen((open) => !open)}
                aria-label="Toggle menu"
              >
                <Menu className="h-5 w-5" />
              </Button>
            )}
            <div className="min-w-0 leading-tight">
              {title ? (
                <h1 className="truncate text-sm font-semibold tracking-tight text-gray-900">
                  {title}
                </h1>
              ) : null}
              {description ? (
                <p className="truncate text-xs text-gray-500">{description}</p>
              ) : null}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {actions}
              <Badge
              variant="outline"
              className="shrink-0 border-brand-blue/25 bg-brand-blue/5 px-2.5 py-1 text-xs font-semibold uppercase tracking-wide text-gray-900"
            >
              {planLabel}
            </Badge>
            {!subscription.hasAccess && (
              <Button
                size="sm"
                variant="outline"
                className="h-8 border-brand-blue/30 text-brand-blue hover:bg-brand-blue/5"
                onClick={() => router.push("/dashboard/settings")}
              >
                <CreditCard className="mr-1.5 h-4 w-4" />
                <span className="hidden sm:inline">Upgrade</span>
              </Button>
            )}
            {isDemoEmail(user?.email) && (
              <Badge
                variant="outline"
                className="shrink-0 border-amber-500/40 bg-amber-50 text-sm font-semibold uppercase tracking-wide text-amber-700"
              >
                Demo
              </Badge>
            )}
            <NotificationDropdown />
          </div>
        </header>

        <main
          className={
            isWorkspacePage
              ? "flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
              : "flex min-h-0 min-w-0 flex-1 flex-col overflow-auto overscroll-contain"
          }
        >
          <SubscriptionProvider subscription={subscription} loading={loading}>
            {/*
              flex-1 fills the main viewport; body cards grow to remaining height
              after banners while keeping page padding.
            */}
            <div
              className={[
                "mx-auto flex w-full flex-1 flex-col space-y-3 p-3 sm:p-4",
                isHomePage ? "max-w-[1400px]" : "max-w-none",
                isWorkspacePage ? "min-h-0 overflow-hidden" : "",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              <SubscriptionDisclaimerCard
                visible={shouldShowDisclaimer}
                message={subscription.message}
              />
              {currentPageRequiresPremium &&
                subscription.hasAccess &&
                !pathname.startsWith("/dashboard/chatbots") && <PlanLimitsBanner />}
              {useBodyCard ? (
                <Card
                  className={[
                    "flex flex-1 flex-col bg-white",
                    isWorkspacePage ? "min-h-0 overflow-hidden" : "",
                    pathname === "/dashboard/leads" ? "p-0" : "p-3 sm:p-4",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                >
                  {isWorkspacePage ? (
                    <div className="flex min-h-0 flex-1 flex-col">
                      {children}
                    </div>
                  ) : (
                    children
                  )}
                </Card>
              ) : (
                children
              )}
            </div>
          </SubscriptionProvider>
        </main>
      </div>
    </div>
  );
}



