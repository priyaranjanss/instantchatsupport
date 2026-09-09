"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { isSuperAdmin } from "@/lib/roles";
import {
  LayoutDashboard,
  Users,
  LogOut,
  MessageSquare,
  Settings,
  Ticket,
  Bell,
  Menu,
  ChevronDown,
  Shield,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { useSiteSettings } from "@/components/site-settings-provider";
import NotificationDropdown from "@/components/notification-dropdown";
import { cn } from "@/lib/utils";

/** Shared body spacing with dashboard (`p-3 sm:p-4`, `space-y-3`). */
export function SuperAdminPageBody({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const pathname = usePathname();
  const isHomePage = pathname === "/super-admin";

  return (
    <div
      className={cn(
        // Fill the main viewport height; body card grows with flex-1.
        "mx-auto flex w-full flex-1 flex-col space-y-3 p-3 sm:p-4",
        isHomePage ? "max-w-[1400px]" : "max-w-none",
        className
      )}
    >
      {isHomePage ? (
        children
      ) : (
        <Card className="flex flex-1 flex-col bg-white p-3 sm:p-4">
          {children}
        </Card>
      )}
    </div>
  );
}

interface SuperAdminLayoutProps {
  children: React.ReactNode;
  title?: string;
  description?: string;
  actions?: ReactNode;
}

const navSections = [
  {
    label: "Main",
    items: [{ href: "/super-admin", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    label: "Platform",
    items: [
      { href: "/super-admin/owners", label: "Super Admins", icon: Shield },
      { href: "/super-admin/admins", label: "Admins", icon: Users },
    ],
  },
  {
    label: "Content",
    items: [
      { href: "/super-admin/notifications", label: "Notifications", icon: Bell },
    ],
  },
  {
    label: "Account",
    items: [
      { href: "/super-admin/tickets", label: "Support Tickets", icon: Ticket },
      { href: "/super-admin/settings", label: "Settings", icon: Settings },
    ],
  },
];

export default function SuperAdminLayout({
  children,
  title,
  description,
  actions,
}: SuperAdminLayoutProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(true);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  let siteSettings = { siteName: "ICS", logoUrl: null as string | null };
  try {
    const ctx = useSiteSettings();
    siteSettings = {
      siteName: ctx.settings.siteName || "ICS",
      logoUrl: ctx.settings.logoUrl || null,
    };
  } catch {
    /* defaults */
  }

  const siteName = process.env.NEXT_PUBLIC_NAVBAR_NAME || siteSettings.siteName;

  useEffect(() => {
    const mobile = window.innerWidth < 768;
    setIsMobile(mobile);
    setMobileSidebarOpen(!mobile);
  }, []);

  useEffect(() => {
    const onResize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      setMobileSidebarOpen(!mobile);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.replace("/login");
      return;
    }
    try {
      const payload = JSON.parse(atob(token.split(".")[1]));
      if (!isSuperAdmin(payload.role)) {
        router.replace("/dashboard");
        return;
      }
      setUser({ email: payload.email, role: payload.role, name: payload.name });
    } catch {
      router.replace("/login");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    if (window.innerWidth < 768) setMobileSidebarOpen(false);
    else setMobileSidebarOpen(true);
  }, [pathname]);

  const handleLogout = async () => {
    localStorage.removeItem("token");
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
  };

  const isActive = (href: string) => {
    if (href === "/super-admin") return pathname === "/super-admin";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  if (loading || !user) {
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center bg-[#f4f7fb] p-4">
        <Loader2 className="h-8 w-8 animate-spin text-brand-blue mb-3" />
        <p className="text-xs font-semibold text-gray-500 tracking-widest uppercase animate-pulse">
          Loading Administration...
        </p>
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
        <div className="flex h-14 shrink-0 items-center gap-2 border-b border-gray-200 px-4">
          <Link href="/super-admin" className="flex min-w-0 items-center gap-2">
            {siteSettings.logoUrl ? (
              <Image
                src={siteSettings.logoUrl}
                alt={siteName}
                width={120}
                height={28}
                className="h-7 w-auto max-w-[88px] object-contain"
              />
            ) : (
              <MessageSquare className="h-[23px] w-[23px] shrink-0 text-brand-blue" />
            )}
            <span className="truncate text-sm font-semibold tracking-tight text-brand-blue">
              {siteName}
            </span>
          </Link>
          <Badge
            variant="outline"
            className="ml-auto shrink-0 border-brand-blue/25 bg-brand-blue/5 px-1.5 py-0 text-[9px] font-semibold uppercase tracking-wide text-brand-blue"
          >
            Super Admin
          </Badge>
        </div>

        <nav className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4 space-y-5">
          {navSections.map((section) => (
            <div key={section.label}>
              <p className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                {section.label}
              </p>
              <div className="space-y-0.5">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href);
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
                      {!active && section.label !== "Main" && null}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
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
                    router.push("/super-admin/settings");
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
        <header className="relative flex h-14 shrink-0 items-center justify-between gap-3 border-b border-gray-300/70 bg-[#e8eaee] px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-9 shrink-0 rounded-md"
              onClick={() => setMobileSidebarOpen((open) => !open)}
              aria-label="Toggle menu"
            >
              <Menu className="h-5 w-5" />
            </Button>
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
            <NotificationDropdown />
          </div>
        </header>

        <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-auto overscroll-contain">
          {children}
        </main>
      </div>
    </div>
  );
}



