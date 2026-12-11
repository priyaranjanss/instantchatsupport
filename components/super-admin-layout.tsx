"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter, usePathname } from "next/navigation";
import { LayoutDashboard, Building2, ShieldCheck, Megaphone, LifeBuoy, Settings, Undo2, Clock, Wrench } from "lucide-react";
import Shell, { ShellLoading, type ShellNavSection } from "@/components/console/shell";
import { PageContainer } from "@/components/console/page";
import { isSuperAdmin } from "@/lib/roles";
import { fetchSession, clearSessionCache } from "@/lib/client-auth";

/** Kept for existing imports; pages no longer need an extra wrapper. */
export function SuperAdminPageBody({ children }: { children: ReactNode; className?: string }) {
  return <>{children}</>;
}

interface SuperAdminLayoutProps {
  children: ReactNode;
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  meta?: ReactNode;
  fullHeight?: boolean;
  wide?: boolean;
}

const sections: ShellNavSection[] = [
  { items: [{ href: "/super-admin", label: "Overview", icon: LayoutDashboard }] },
  {
    label: "Platform",
    items: [
      { href: "/super-admin/admins", label: "Customers", icon: Building2 },
      { href: "/super-admin/owners", label: "Administrators", icon: ShieldCheck },
    ],
  },
  {
    label: "Operations",
    items: [
      { href: "/super-admin/tickets", label: "Support desk", icon: LifeBuoy },
      { href: "/super-admin/notifications", label: "Announcements", icon: Megaphone },
      { href: "/super-admin/refunds", label: "Refunds", icon: Undo2 },
      { href: "/super-admin/support-promise", label: "Support promise", icon: Clock },
      { href: "/super-admin/actions-pilot", label: "Store actions pilot", icon: Wrench },
    ],
  },
  { label: "System", items: [{ href: "/super-admin/settings", label: "Settings", icon: Settings }] },
];

export default function SuperAdminLayout({
  children,
  title,
  description,
  actions,
  meta,
  fullHeight = false,
  wide = false,
}: SuperAdminLayoutProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<{ name?: string; email?: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchSession().then((session) => {
      if (cancelled) return;
      if (!session) return router.replace("/login");
      if (!isSuperAdmin(session.role)) return router.replace("/dashboard");
      setUser(session as { name?: string; email?: string });
    });
    return () => {
      cancelled = true;
    };
  }, [router]);

  if (!user) return <ShellLoading />;

  const handleLogout = async () => {
    clearSessionCache();
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
  };

  const isActive = (href: string) =>
    pathname === href || (href !== "/super-admin" && pathname.startsWith(`${href}/`));

  return (
    <Shell
      tone="navy"
      homeHref="/super-admin"
      product="Admin"
      sections={sections}
      isActive={isActive}
      user={user}
      userSubtitle="Super admin"
      menuItems={[{ label: "Settings", onSelect: () => router.push("/super-admin/settings") }]}
      onSignOut={handleLogout}
      fullHeight={fullHeight}
      page={{ title, description, actions, meta }}
    >
      <PageContainer fullHeight={fullHeight} wide={wide || fullHeight}>
        {fullHeight ? <div className="flex min-h-0 flex-1 flex-col">{children}</div> : children}
      </PageContainer>
    </Shell>
  );
}
