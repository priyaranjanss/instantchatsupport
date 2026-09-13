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
  Sparkles,
  Loader2,
} from "lucide-react";
import NotificationDropdown from "@/components/notification-dropdown";
import Image from "next/image";
import { useSiteSettings } from "@/components/site-settings-provider";
import PlanLimitsBanner from "@/components/plan-limits-banner";
import { SubscriptionProvider } from "@/components/subscription-context";
import { SubscriptionDisclaimerCard } from "@/components/subscription-disclaimer-card";
import { isSuperAdmin } from "@/lib/roles";
import { cn } from "@/lib/utils";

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

  const fetchUserProfile = async (authToken: string) => {
    try {
      const res = await fetch("/api/user/profile", {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        setUser((prev: any) => ({
          ...prev,
          name: data.name || prev?.name || "",
          email: data.email || prev?.email || "",
        }));
      }
    } catch (error) {
      console.error("Fetch profile error:", error);
    }
  };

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
      fetchUserProfile(token);
      fetchSubscription();
    } catch (error) {
      console.error("Token decode error:", error);
      localStorage.removeItem("token");
      router.replace("/login");
    }

    const handleProfileUpdate = () => {
      const currentToken = localStorage.getItem("token");
      if (currentToken) fetchUserProfile(currentToken);
    };

    window.addEventListener("user-profile-updated", handleProfileUpdate);
    return () => window.removeEventListener("user-profile-updated", handleProfileUpdate);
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
  const siteName = process.env.NEXT_PUBLIC_NAVBAR_NAME || siteSettings.siteName || "ICS";
  const planLabel = subscription.hasAccess ? subscription.plan : "Free";

  const isActive = (href: string) =>
    pathname === href || (href !== "/dashboard" && pathname.startsWith(`${href}/`));

  if (!user || loading) {
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center bg-background p-4">
        <Loader2 className="h-8 w-8 animate-spin text-primary mb-3" />
        <p className="text-xs font-semibold text-muted-foreground tracking-widest uppercase animate-pulse">
          Loading Workspace...
        </p>
      </div>
    );
  }

  return (
    <div className="app-console relative flex h-screen overflow-hidden bg-background">
      {isMobile && mobileSidebarOpen && (
        <button
          type="button"
          className="absolute inset-0 z-40 bg-black/20 md:hidden"
          aria-label="Close sidebar"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      <aside
        className={[
          "z-50 flex w-[260px] flex-col border-r border-slate-200/80 bg-white transition-transform duration-200 ease-in-out shadow-xs rounded-none",
          "fixed inset-y-0 left-0 md:static md:translate-x-0 md:shrink-0",
          mobileSidebarOpen ? "translate-x-0" : "-translate-x-full",
        ].join(" ")}
      >
        {/* Brand row */}
        <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b-2 border-black/20 px-4 bg-white text-slate-900 rounded-none">
          <Link href="/dashboard" className="flex min-w-0 items-center gap-2.5">
            <Image
              src="/icon.svg"
              alt={siteName}
              width={28}
              height={28}
              className="h-7 w-7 object-contain rounded-md shrink-0"
            />
            <span className="truncate text-sm font-bold tracking-tight text-slate-900">
              {siteName}
            </span>
          </Link>
          <Badge
            className="shrink-0 bg-primary/10 text-primary border border-primary/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-[6px]"
          >
            {planLabel}
          </Badge>
        </div>

        <nav className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-5 space-y-6">
          {navSections.map((section) => {
            const items = section.items.filter(
              (item) => !("plugin" in item) || plugins[item.plugin as keyof typeof plugins]
            );
            if (items.length === 0) return null;

            return (
              <div key={section.label}>
                <p className="mb-2 px-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  {section.label}
                </p>
                <div className="space-y-1">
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
                        className={cn(
                          "group flex items-center gap-3 rounded-[6px] px-3 py-2 text-xs font-semibold transition-all duration-200",
                          active
                            ? "bg-primary/10 text-primary shadow-2xs"
                            : "text-slate-600 hover:bg-blue-50/80 hover:text-primary"
                        )}
                      >
                        <Icon
                          className={cn(
                            "h-4 w-4 shrink-0 transition-colors",
                            active
                              ? "text-primary"
                              : "text-slate-400 group-hover:text-primary"
                          )}
                        />
                        <span className="flex-1 truncate">{item.label}</span>
                        {isPremiumPage && !subscription.hasAccess && (
                          <span className="text-[10px] font-bold text-amber-600 bg-amber-50 border border-amber-200/60 px-1.5 py-0.2 rounded-[4px]">Pro</span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        {/* User Footer Menu */}
        <div className="shrink-0 border-t border-slate-200/80 p-2 bg-slate-50/50">
          <div className="relative">
            <button
              type="button"
              onClick={() => setUserMenuOpen((o) => !o)}
              className="flex w-full items-center gap-2.5 rounded-[6px] p-2 text-left transition-all hover:bg-white hover:shadow-xs border border-transparent hover:border-slate-200/80"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] bg-primary text-xs font-bold text-white shadow-xs">
                {(user?.name || user?.email?.split("@")[0] || "U")?.[0]?.toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-slate-900 leading-snug">
                  {user?.name || user?.email?.split("@")[0] || "User"}
                </p>
                <p className="truncate text-[11px] text-slate-500">{user?.email}</p>
              </div>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
                  userMenuOpen ? "rotate-180" : ""
                }`}
              />
            </button>
            {userMenuOpen && (
              <div className="absolute bottom-full left-0 right-0 z-50 mb-2 rounded-[6px] border border-slate-200 bg-white p-1.5 shadow-lg space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setUserMenuOpen(false);
                    router.push("/dashboard/settings");
                  }}
                  className="flex w-full items-center gap-2 rounded-[6px] px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-blue-50/80 hover:text-primary transition-colors"
                >
                  <Settings className="h-4 w-4 text-slate-400" />
                  Settings
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2 rounded-[6px] px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors"
                >
                  <LogOut className="h-4 w-4 text-rose-500" />
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>

      <div className="relative flex min-h-0 min-w-0 flex-1 flex-col bg-slate-50">
        <header className="relative flex h-16 shrink-0 items-center justify-between gap-3 border-b-2 border-black/20 bg-white px-4 rounded-none">
          <div className="flex min-w-0 items-center gap-3">
            {pathname.split("/").filter(Boolean).length >= 3 ? (
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8 shrink-0 rounded-[6px] border-slate-200 text-slate-700 hover:bg-blue-50/80 hover:text-primary hover:border-primary/40 transition-colors"
                onClick={() => router.back()}
                aria-label="Go back"
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
            ) : (
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8 shrink-0 rounded-[6px] border-slate-200 text-slate-700 hover:bg-blue-50/80 hover:text-primary hover:border-primary/40 transition-colors md:hidden"
                onClick={() => setMobileSidebarOpen((open) => !open)}
                aria-label="Toggle menu"
              >
                <Menu className="h-4 w-4" />
              </Button>
            )}
            <div className="min-w-0 leading-tight">
              {title ? (
                <h1 className="truncate text-sm font-bold tracking-tight text-slate-900">
                  {title}
                </h1>
              ) : null}
              {description ? (
                <p className="truncate text-xs text-slate-500">{description}</p>
              ) : null}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2.5">
            {actions}
            <Badge
              className="shrink-0 bg-primary/10 text-primary border border-primary/20 px-2.5 py-1 text-xs font-bold uppercase tracking-wider rounded-[6px]"
            >
              {planLabel}
            </Badge>
            {!subscription.hasAccess && (
              <Button
                size="sm"
                className="h-8 rounded-[6px] bg-primary text-white hover:bg-[#2D4FD6] font-semibold text-xs shadow-sm transition-all flex items-center gap-1.5"
                onClick={() => router.push("/dashboard/settings")}
              >
                <CreditCard className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Upgrade</span>
              </Button>
            )}
            <NotificationDropdown />
          </div>
        </header>

        <main
          className={
            isWorkspacePage
              ? "flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-slate-50"
              : "flex min-h-0 min-w-0 flex-1 flex-col overflow-auto overscroll-contain bg-slate-50"
          }
        >
          <SubscriptionProvider subscription={subscription} loading={loading}>
            {/*
              flex-1 fills the main viewport; body cards grow to remaining height
              after banners while keeping page padding.
            */}
            <div
              className={[
                "mx-auto flex w-full flex-1 flex-col space-y-4 p-4",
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
              {isWorkspacePage ? (
                <div className="flex min-h-0 flex-1 flex-col">
                  {children}
                </div>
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



