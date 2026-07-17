"use client";

import { ReactNode, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  MessageSquare,
  LayoutDashboard,
  Bot,
  MessageCircle,
  BarChart3,
  Settings,
  LogOut,
  CreditCard,
  PanelLeftClose,
  PanelLeftOpen,
  UserCheck,
  Gauge,
  Ticket,
  GraduationCap,
  Palette,
  Zap,
  HelpCircle,
  Menu,
} from "lucide-react";
import NotificationDropdown from "@/components/notification-dropdown";
import Image from "next/image";
import { useSiteSettings } from "@/components/site-settings-provider";
import PlanLimitsBanner from "@/components/plan-limits-banner";
import { SubscriptionProvider } from "@/components/subscription-context";
import { SubscriptionDisclaimerCard } from "@/components/subscription-disclaimer-card";

interface DashboardLayoutProps {
  children: ReactNode;
}

const SIDEBAR_EXPANDED = "md:w-64";
const SIDEBAR_COLLAPSED = "md:w-[4.75rem]";

export default function DashboardLayout({ children }: DashboardLayoutProps) {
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
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    const mobile = window.innerWidth < 768;
    setIsMobile(mobile);
    setSidebarOpen(!mobile);
    const savedCollapsed = localStorage.getItem("sidebarCollapsed");
    if (savedCollapsed !== null) {
      setSidebarCollapsed(savedCollapsed === "true");
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("sidebarCollapsed", sidebarCollapsed.toString());
  }, [sidebarCollapsed]);

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (mobile) {
        setSidebarOpen(false);
      } else {
        setSidebarOpen(true);
      }
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/login");
      return;
    }

    try {
      const payload = JSON.parse(atob(token.split(".")[1]));
      if (payload.exp && payload.exp * 1000 < Date.now()) {
        localStorage.removeItem("token");
        router.push("/login");
        return;
      }
      setUser(payload);
      fetchSubscription();
    } catch (error) {
      console.error("Token decode error:", error);
      localStorage.removeItem("token");
      router.push("/login");
    }
  }, [router]);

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

  const handleLogout = () => {
    localStorage.removeItem("token");
    router.push("/login");
  };

  const navItems = [
    { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
    { href: "/dashboard/chatbots", label: "Chatbots", icon: Bot },
    { href: "/dashboard/chatbot-tickets", label: "Chatbot Tickets", icon: Ticket },
    { href: "/dashboard/training", label: "Knowledge Base", icon: GraduationCap },
    { href: "/dashboard/customization", label: "Widget Customization", icon: Palette },
    { href: "/dashboard/conversations", label: "Conversations", icon: MessageCircle },
    { href: "/dashboard/leads", label: "Leads", icon: UserCheck },
    { href: "/dashboard/workflows", label: "Workflows", icon: Zap },
    { href: "/dashboard/tickets", label: "Support", icon: HelpCircle },
    { href: "/dashboard/analytics", label: "Analytics", icon: BarChart3 },
    { href: "/dashboard/limits", label: "Limits", icon: Gauge },
    { href: "/dashboard/settings", label: "Settings", icon: Settings },
  ];

  const [plugins, setPlugins] = useState({ workflows: true });

  useEffect(() => {
    fetch("/api/plugins/check")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => data && setPlugins(data))
      .catch(() => {});
  }, []);

  const filteredNavItems = navItems.filter(
    (item) => item.href !== "/dashboard/workflows" || plugins.workflows
  );

  const premiumPages = [
    "/dashboard",
    "/dashboard/chatbots",
    "/dashboard/chatbot-tickets",
    "/dashboard/training",
    "/dashboard/customization",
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
  const isConversationsPage = pathname === "/dashboard/conversations";
  const isLeadsPage = pathname === "/dashboard/leads";
  const isFlushPage = isConversationsPage || isLeadsPage;
  const siteName = siteSettings.siteName || "ChatFlow";

  const sidebarWidthClass = sidebarCollapsed ? SIDEBAR_COLLAPSED : SIDEBAR_EXPANDED;

  if (!user || loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background bg-brand-mesh">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-brand-blue border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-background bg-brand-mesh">
      {/* Full-width header */}
      <header className="relative z-50 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-brand-blue/10 bg-white/95 px-4 backdrop-blur-md sm:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 shrink-0 rounded-lg md:hidden"
            onClick={() => setSidebarOpen((open) => !open)}
            aria-label={sidebarOpen ? "Close menu" : "Open menu"}
          >
            <Menu className="h-5 w-5" />
          </Button>

          <Link href="/dashboard" className="flex min-w-0 items-center gap-2.5 md:hidden">
            {siteSettings.logoUrl ? (
              <Image
                src={siteSettings.logoUrl}
                alt={siteName}
                width={100}
                height={28}
                className="h-7 w-auto max-w-[120px] object-contain"
              />
            ) : (
              <>
                <MessageSquare className="h-6 w-6 shrink-0 text-brand-blue" />
                <span className="truncate text-base font-bold bg-gradient-to-r from-brand-blue-light to-brand-blue-dark bg-clip-text text-transparent">{siteName}</span>
              </>
            )}
          </Link>

          <Link href="/dashboard" className="hidden min-w-0 items-center gap-2.5 md:flex">
            {siteSettings.logoUrl ? (
              <>
                <Image
                  src={siteSettings.logoUrl}
                  alt={siteName}
                  width={100}
                  height={28}
                  className="h-7 w-auto max-w-[120px] object-contain"
                />
                <span className="truncate text-base font-bold bg-gradient-to-r from-brand-blue-light to-brand-blue-dark bg-clip-text text-transparent">{siteName}</span>
              </>
            ) : (
              <>
                <MessageSquare className="h-6 w-6 shrink-0 text-brand-blue" />
                <span className="truncate text-base font-bold bg-gradient-to-r from-brand-blue-light to-brand-blue-dark bg-clip-text text-transparent">{siteName}</span>
              </>
            )}
          </Link>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {!subscription.hasAccess && (
            <Button
              size="sm"
              className="btn-brand h-9 px-3 font-semibold sm:px-4"
              onClick={() => router.push("/dashboard/settings")}
            >
              <CreditCard className="mr-1.5 h-4 w-4 sm:mr-2" />
              <span className="hidden sm:inline">Upgrade</span>
            </Button>
          )}
          <NotificationDropdown />
        </div>
      </header>

      {/* Body: sidebar + main */}
      <div className="relative flex min-h-0 flex-1">
        {isMobile && sidebarOpen && (
          <button
            type="button"
            className="fixed inset-0 top-14 z-30 bg-black/40 md:hidden"
            aria-label="Close sidebar"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        <aside
          className={[
            "flex flex-col border-r border-brand-blue/10 bg-white/95 shadow-brand backdrop-blur-md transition-[width,transform] duration-300 ease-in-out",
            "fixed bottom-0 left-0 top-14 z-40 w-[17.5rem]",
            sidebarOpen ? "translate-x-0" : "-translate-x-full",
            "md:relative md:top-0 md:translate-x-0 md:shrink-0",
            sidebarWidthClass,
          ].join(" ")}
        >
          {/* Sidebar collapse/expand control — desktop only */}
          <div
            className={`hidden h-16 shrink-0 items-center border-b border-brand-blue/10 md:flex ${
              sidebarCollapsed ? "justify-center px-2" : "justify-end px-4"
            }`}
          >
            {!sidebarCollapsed ? (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 shrink-0 rounded-lg"
                onClick={() => setSidebarCollapsed(true)}
                title="Collapse sidebar"
              >
                <PanelLeftClose className="h-4 w-4 text-muted-foreground" />
              </Button>
            ) : (
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 rounded-lg"
                onClick={() => setSidebarCollapsed(false)}
                title="Expand sidebar"
              >
                <PanelLeftOpen className="h-4 w-4 text-muted-foreground" />
              </Button>
            )}
          </div>

          <nav
            className={`min-h-0 flex-1 overflow-y-auto overscroll-contain ${
              sidebarCollapsed ? "space-y-1 p-2" : "space-y-1 p-3"
            }`}
          >
            {filteredNavItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                pathname === item.href ||
                (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));
              const isPremiumPage = premiumPages.some(
                (page) => item.href === page || item.href.startsWith(`${page}/`)
              );

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => isMobile && setSidebarOpen(false)}
                  className={`group relative flex items-center rounded-xl text-sm font-medium transition-all duration-200 ${
                    sidebarCollapsed ? "justify-center px-2 py-2.5" : "justify-between gap-2 px-3 py-2.5"
                  } ${
                    isActive
                      ? "bg-gradient-to-r from-brand-blue to-brand-purple text-white shadow-brand-glow"
                      : "text-muted-foreground hover:bg-brand-blue/8 hover:text-brand-blue"
                  }`}
                  title={sidebarCollapsed ? item.label : undefined}
                >
                  {isActive && !sidebarCollapsed && (
                    <div className="absolute left-0 top-1/2 h-7 w-1 -translate-y-1/2 rounded-r-full bg-gradient-to-b from-brand-cyan to-brand-green" />
                  )}
                  {sidebarCollapsed ? (
                    <Icon className="h-5 w-5" />
                  ) : (
                    <>
                      <div className="flex min-w-0 items-center gap-3">
                        <Icon className="h-5 w-5 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </div>
                      {isPremiumPage && !subscription.hasAccess && (
                        <Badge
                          variant="outline"
                          className="shrink-0 border-brand-orange/40 px-1.5 py-0 text-[10px] text-brand-orange"
                        >
                          Pro
                        </Badge>
                      )}
                    </>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* User footer */}
          <div className={`shrink-0 border-t border-brand-blue/10 ${sidebarCollapsed ? "p-2" : "p-3"}`}>
            {sidebarCollapsed ? (
              <div className="flex flex-col items-center gap-2">
                <div
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-brand-blue to-brand-purple text-sm font-bold text-white shadow-brand"
                  title={user.email}
                >
                  {user.email?.[0]?.toUpperCase()}
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 hover:bg-destructive/10 hover:text-destructive"
                  onClick={handleLogout}
                  title="Sign out"
                >
                  <LogOut className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <div className="rounded-xl border border-brand-blue/10 bg-brand-blue/[0.03] p-3">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-blue to-brand-purple text-sm font-bold text-white">
                    {user.email?.[0]?.toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">
                      {user.name || user.email.split("@")[0]}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                    <span
                      className={`mt-2 inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                        subscription.hasAccess
                          ? "border-brand-blue/20 bg-brand-blue/10 text-brand-blue"
                          : "border-muted-foreground/20 bg-muted text-muted-foreground"
                      }`}
                    >
                      {subscription.hasAccess ? subscription.plan : "Free"}
                    </span>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 shrink-0"
                    onClick={() => router.push("/dashboard/settings")}
                    title="Settings"
                  >
                    <Settings className="h-4 w-4 text-muted-foreground" />
                  </Button>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-3 flex w-full items-center gap-2 rounded-lg px-2 py-2 text-xs text-muted-foreground transition-colors hover:bg-destructive/5 hover:text-destructive"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </div>
            )}
          </div>
        </aside>

        {/* Main content */}
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <main
            className={`flex min-h-0 flex-1 flex-col overflow-auto overscroll-contain ${
              isFlushPage ? "p-0" : "p-4 sm:p-5 lg:p-6 xl:p-8"
            }`}
          >
            <SubscriptionProvider subscription={subscription} loading={loading}>
              <div
                className={`mx-auto flex w-full min-h-0 flex-1 flex-col ${
                  isFlushPage ? "max-w-none" : "max-w-[1600px]"
                }`}
              >
                {!isFlushPage && (
                  <SubscriptionDisclaimerCard
                    visible={shouldShowDisclaimer}
                    message={subscription.message}
                  />
                )}
                {isFlushPage && (
                  <div className="shrink-0 px-3 pt-3 sm:px-4 sm:pt-4 lg:px-5">
                    <SubscriptionDisclaimerCard
                      visible={shouldShowDisclaimer}
                      message={subscription.message}
                    />
                  </div>
                )}
                {currentPageRequiresPremium &&
                  subscription.hasAccess &&
                  !pathname.startsWith("/dashboard/chatbots") && <PlanLimitsBanner />}
                {children}
              </div>
            </SubscriptionProvider>
          </main>
        </div>
      </div>
    </div>
  );
}
