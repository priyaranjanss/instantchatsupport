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
  ArrowLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useSiteSettings } from "@/components/site-settings-provider";
import NotificationDropdown from "@/components/notification-dropdown";
import { cn } from "@/lib/utils";

/** Pass-through body container to ensure no double-padding wrapping occurs. */
export function SuperAdminPageBody({
  children,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <>{children}</>;
}

interface SuperAdminLayoutProps {
  children: ReactNode;
  title?: ReactNode;
  description?: string;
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
      if (!isSuperAdmin(payload.role)) {
        router.replace("/dashboard");
        return;
      }
      setUser(payload);
    } catch {
      localStorage.removeItem("token");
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

  const isActive = (href: string) =>
    pathname === href || (href !== "/super-admin" && pathname.startsWith(`${href}/`));

  if (!user || loading) {
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center bg-background p-4">
        <Loader2 className="h-8 w-8 animate-spin text-primary mb-3" />
        <p className="text-xs font-semibold text-muted-foreground tracking-widest uppercase animate-pulse">
          Loading Administration...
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
          "z-50 flex w-[260px] flex-col border-r border-white/10 bg-surface-deep text-white transition-transform duration-200 ease-in-out shadow-lg rounded-none",
          "fixed inset-y-0 left-0 md:static md:translate-x-0 md:shrink-0",
          mobileSidebarOpen ? "translate-x-0" : "-translate-x-full",
        ].join(" ")}
      >
        {/* Brand row */}
        <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-white/10 px-4 bg-surface-deep text-white rounded-none">
          <Link href="/super-admin" className="flex min-w-0 items-center gap-2.5">
            <Image
              src="/icon.svg"
              alt={siteName}
              width={28}
              height={28}
              className="h-7 w-7 object-contain rounded-md shrink-0"
            />
            <span className="truncate text-sm font-bold tracking-tight text-white">
              {siteName}
            </span>
          </Link>
          <Badge
            className="shrink-0 bg-white/15 text-white border border-white/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-[6px]"
          >
            Super Admin
          </Badge>
        </div>

        {/* Sidebar Nav */}
        <nav className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-5 space-y-6">
          {navSections.map((section) => (
            <div key={section.label}>
              <p className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wider text-white/45">
                {section.label}
              </p>
              <div className="space-y-1">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href);

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => isMobile && setMobileSidebarOpen(false)}
                      className={cn(
                        "group flex items-center gap-3 rounded-[6px] px-3 py-2 text-xs font-semibold transition-all duration-200",
                        active
                          ? "bg-white/15 text-white shadow-xs"
                          : "text-white/70 hover:bg-white/10 hover:text-white"
                      )}
                    >
                      <Icon
                        className={cn(
                          "h-4 w-4 shrink-0 transition-colors",
                          active
                            ? "text-white"
                            : "text-white/50 group-hover:text-white"
                        )}
                      />
                      <span className="flex-1 truncate">{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* User Footer Menu */}
        <div className="shrink-0 border-t border-white/10 p-2 bg-black/20">
          <div className="relative">
            <button
              type="button"
              onClick={() => setUserMenuOpen((o) => !o)}
              className="flex w-full items-center gap-2.5 rounded-[6px] p-2 text-left transition-all hover:bg-white/10 border border-transparent hover:border-white/10"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] bg-primary text-xs font-bold text-white shadow-xs">
                {user.email?.[0]?.toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-white leading-snug">
                  {user.name || user.email?.split("@")[0]}
                </p>
                <p className="truncate text-[11px] text-white/60">{user.email}</p>
              </div>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-white/60 transition-transform duration-200 ${
                  userMenuOpen ? "rotate-180" : ""
                }`}
              />
            </button>
            {userMenuOpen && (
              <div className="absolute bottom-full left-0 right-0 z-50 mb-2 rounded-[6px] border border-white/15 bg-surface-deep p-1.5 shadow-xl space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setUserMenuOpen(false);
                    router.push("/super-admin/settings");
                  }}
                  className="flex w-full items-center gap-2 rounded-[6px] px-3 py-2 text-xs font-semibold text-white/80 hover:bg-white/10 hover:text-white transition-colors"
                >
                  <Settings className="h-4 w-4 text-white/60" />
                  Account Settings
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2 rounded-[6px] px-3 py-2 text-xs font-semibold text-rose-400 hover:bg-rose-500/20 transition-colors"
                >
                  <LogOut className="h-4 w-4 text-rose-400" />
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
            <Badge
              className="shrink-0 bg-primary/10 text-primary border border-primary/20 px-2.5 py-1 text-xs font-bold uppercase tracking-wider rounded-[6px]"
            >
              Super Admin Console
            </Badge>
            <NotificationDropdown />
          </div>
        </header>

        <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-auto overscroll-contain bg-slate-50">
          <div
            className={cn(
              "mx-auto flex w-full flex-1 flex-col space-y-4 p-4",
              pathname === "/super-admin" ? "max-w-[1400px]" : "max-w-none"
            )}
          >
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
