"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { isSuperAdmin } from "@/lib/roles";
import {
  LayoutDashboard,
  Users,
  CreditCard,
  LogOut,
  Shield,
  Settings,
  Ticket,
  Bell,
  PanelLeftClose,
  PanelLeftOpen,
  PencilLine,
  Menu,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSiteSettings } from "@/components/site-settings-provider";
import NotificationDropdown from "@/components/notification-dropdown";

interface SuperAdminLayoutProps {
  children: React.ReactNode;
}

export default function SuperAdminLayout({ children }: SuperAdminLayoutProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  let siteSettings;
  try {
    const contextSettings = useSiteSettings();
    siteSettings = {
      siteName: contextSettings.settings.siteName || "ChatFlow",
      logoUrl: contextSettings.settings.logoUrl || null,
    };
  } catch (error) {
    console.warn("SiteSettingsProvider not available in SuperAdminLayout, using defaults");
    siteSettings = {
      siteName: "ChatFlow",
      logoUrl: null,
    };
  }

  useEffect(() => {
    const mobile = window.innerWidth < 768;
    setIsMobile(mobile);
    setSidebarOpen(!mobile);
    const saved = localStorage.getItem("superAdminSidebarCollapsed");
    if (saved !== null) setSidebarCollapsed(saved === "true");
  }, []);

  useEffect(() => {
    localStorage.setItem("superAdminSidebarCollapsed", sidebarCollapsed.toString());
  }, [sidebarCollapsed]);

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      setSidebarOpen(!mobile);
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
      if (!isSuperAdmin(payload.role)) {
        router.push("/login");
        return;
      }
      setUser({ email: payload.email, role: payload.role });
    } catch (error) {
      router.push("/login");
    } finally {
      setLoading(false);
    }
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    router.push("/login");
  };

  const superAdminNavItems = [
    { href: "/super-admin", label: "Dashboard", icon: LayoutDashboard },
    { href: "/super-admin/admins", label: "Admins", icon: Users },
    { href: "/super-admin/subscriptions", label: "Subscriptions", icon: CreditCard },
    { href: "/super-admin/tickets", label: "Support Tickets", icon: Ticket },
    { href: "/super-admin/landing-page", label: "Page Editor", icon: PencilLine },
    { href: "/super-admin/notifications", label: "Notifications", icon: Bell },
    { href: "/super-admin/settings", label: "Settings", icon: Settings },
  ];

  const sidebarWidthClass = sidebarCollapsed ? "md:w-[4.75rem]" : "md:w-64";

  if (loading || !user) {
    return (
      <div className="flex h-screen items-center justify-center bg-background bg-brand-mesh">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-brand-blue border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-background bg-brand-mesh">
      <header className="relative z-50 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-brand-blue/10 bg-white/95 px-4 backdrop-blur-md sm:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 shrink-0 rounded-lg md:hidden"
            onClick={() => setSidebarOpen((o) => !o)}
            aria-label="Toggle menu"
          >
            <Menu className="h-5 w-5" />
          </Button>
          <div className="min-w-0 md:hidden">
            <p className="truncate text-base font-bold bg-gradient-to-r from-brand-blue-light to-brand-blue-dark bg-clip-text text-transparent">{siteSettings.siteName}</p>
            <p className="text-xs text-muted-foreground">Super Admin</p>
          </div>
          <Link href="/super-admin" className="hidden min-w-0 items-center gap-2.5 md:flex">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-brand-blue to-brand-purple">
              <Shield className="h-5 w-5 text-white" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold bg-gradient-to-r from-brand-blue-light to-brand-blue-dark bg-clip-text text-transparent">{siteSettings.siteName}</p>
              <p className="text-xs text-muted-foreground">Super Admin Panel</p>
            </div>
          </Link>
        </div>
        <NotificationDropdown />
      </header>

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
            "flex flex-col border-r border-brand-blue/10 bg-white/95 shadow-brand backdrop-blur-md transition-[width,transform] duration-300",
            "fixed bottom-0 left-0 top-14 z-40 w-[17.5rem]",
            sidebarOpen ? "translate-x-0" : "-translate-x-full",
            "md:relative md:top-0 md:translate-x-0 md:shrink-0",
            sidebarWidthClass,
          ].join(" ")}
        >
          <div
            className={`hidden h-16 shrink-0 items-center border-b border-brand-blue/10 md:flex ${sidebarCollapsed ? "justify-center px-2" : "justify-end px-4"
              }`}
          >
            {!sidebarCollapsed ? (
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setSidebarCollapsed(true)}>
                <PanelLeftClose className="h-4 w-4 text-muted-foreground" />
              </Button>
            ) : (
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setSidebarCollapsed(false)}>
                <PanelLeftOpen className="h-4 w-4 text-muted-foreground" />
              </Button>
            )}
          </div>

          <nav className={`min-h-0 flex-1 overflow-y-auto ${sidebarCollapsed ? "space-y-1 p-2" : "space-y-1 p-3"}`}>
            {superAdminNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => isMobile && setSidebarOpen(false)}
                  className={`flex items-center rounded-xl text-sm font-medium transition-all ${sidebarCollapsed ? "justify-center px-2 py-2.5" : "gap-3 px-3 py-2.5"
                    } ${isActive ? "bg-gradient-to-r from-brand-blue to-brand-purple text-white shadow-brand-glow" : "text-muted-foreground hover:bg-brand-blue/8 hover:text-brand-blue"}`}
                  title={sidebarCollapsed ? item.label : undefined}
                >
                  <Icon className="h-5 w-5 shrink-0" />
                  {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}
          </nav>

          <div className={`shrink-0 border-t border-brand-blue/10 ${sidebarCollapsed ? "p-2" : "p-3"}`}>
            {sidebarCollapsed ? (
              <div className="flex flex-col items-center gap-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-brand-blue to-brand-purple text-sm font-bold text-white">
                  {user.email?.[0]?.toUpperCase()}
                </div>
                <Button variant="ghost" size="icon" className="h-8 w-8 hover:text-destructive" onClick={handleLogout}>
                  <LogOut className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <div className="space-y-3 rounded-xl border border-brand-blue/10 p-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-blue to-brand-purple font-bold text-white">
                    {user.email?.[0]?.toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{user.email}</p>
                    <p className="text-xs text-muted-foreground">Super Admin</p>
                  </div>
                </div>
                <Button variant="outline" className="w-full hover:text-destructive" onClick={handleLogout}>
                  <LogOut className="mr-2 h-4 w-4" />
                  Sign out
                </Button>
              </div>
            )}
          </div>
        </aside>

        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <main className="flex min-h-0 flex-1 flex-col overflow-auto overscroll-contain p-4 sm:p-5 lg:p-6 xl:p-8">
            <div className="mx-auto flex w-full min-h-0 flex-1 flex-col max-w-[1600px]">{children}</div>
          </main>
        </div>
      </div>
    </div>
  );
}
