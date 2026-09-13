"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { isSuperAdmin } from "@/lib/roles";
import Link from "next/link";
import SuperAdminLayout, { SuperAdminPageBody } from "@/components/super-admin-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Users,
  Bot,
  MessageCircle,
  DollarSign,
  Activity,
  Shield,
  ArrowUpRight,
  Ticket,
  UserCheck,
  Building2,
} from "lucide-react";

export default function SuperAdminDashboardPage() {
  const router = useRouter();
  const [stats, setStats] = useState({
    totalAccounts: 0,
    totalAdmins: 0,
    superAdmins: 0,
    totalChatbots: 0,
    totalConversations: 0,
    revenue: 0,
    activeSubscriptions: 0,
  });
  const [recentUsers, setRecentUsers] = useState<Array<{
    id: string;
    email: string;
    name: string;
    plan: string;
    createdAt: string;
  }>>([]);
  const [recentTransactions, setRecentTransactions] = useState<Array<{
    id: string;
    userEmail: string;
    userName: string;
    plan: string;
    price: number;
    createdAt: string;
  }>>([]);
  const [loading, setLoading] = useState(true);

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
    } catch {
      router.push("/login");
      return;
    }

    fetchSuperAdminStats();
  }, [router]);

  const fetchSuperAdminStats = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch("/api/super-admin/stats", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        setStats(data);
        setRecentUsers(data.recentUsers || []);
        setRecentTransactions(data.recentTransactions || []);
      }
    } catch (error) {
      console.error("Error fetching admin stats:", error);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    {
      title: "Total Admins",
      value: stats.totalAdmins,
      icon: Users,
      href: "/super-admin/admins",
      iconBg: "bg-blue-500/15 text-blue-600 border border-blue-500/25 dark:bg-blue-500/25 dark:text-blue-400 dark:border-blue-500/35",
      badge: "SaaS Customers",
      subtext: "Registered Organizations",
    },
    {
      title: "Active Subscriptions",
      value: stats.activeSubscriptions || 0,
      icon: Activity,
      href: "/super-admin/admins",
      iconBg: "bg-violet-500/15 text-violet-600 border border-violet-500/25 dark:bg-violet-500/25 dark:text-violet-400 dark:border-violet-500/35",
      badge: "Paid & Trialing",
      subtext: "Active Member Plans",
    },
    {
      title: "Gross Revenue",
      value: `$${stats.revenue.toLocaleString()}`,
      icon: DollarSign,
      href: "/super-admin/settings",
      iconBg: "bg-emerald-500/15 text-emerald-600 border border-emerald-500/25 dark:bg-emerald-500/25 dark:text-emerald-400 dark:border-emerald-500/35",
      badge: "Earnings",
      subtext: "Total Platform Volume",
    },
    {
      title: "Total Chatbots",
      value: stats.totalChatbots,
      icon: Bot,
      href: "/super-admin/admins",
      iconBg: "bg-amber-500/15 text-amber-600 border border-amber-500/25 dark:bg-amber-500/25 dark:text-amber-400 dark:border-amber-500/35",
      badge: "Deployed",
      subtext: "Active AI Assistants",
    },
  ];

  const formatRelativeTime = (dateStr: string) => {
    if (!dateStr) return "N/A";
    const diffMins = Math.floor((Date.now() - new Date(dateStr).getTime()) / 60000);
    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${Math.floor(diffHours / 24)}d ago`;
  };

  return (
    <SuperAdminLayout
      title="Platform Dashboard"
      description="System overview — customer accounts, subscription revenue, and active AI assistants."
    >
      <SuperAdminPageBody>
        <div className="space-y-4">
          {/* Metric cards */}
          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-28 animate-pulse rounded-sm bg-card border border-border" />
              ))}
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {statCards.map((stat) => {
                const Icon = stat.icon;
                return (
                  <button
                    key={stat.title}
                    type="button"
                    onClick={() => router.push(stat.href)}
                    className="group relative overflow-hidden rounded-sm border border-border bg-card p-4 text-left transition-all duration-300 hover:shadow-md hover:border-primary/40 hover:-translate-y-0.5"
                  >
                    <div className="flex items-center justify-between mb-2 relative z-10">
                      <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        {stat.title}
                      </span>
                      <div className={`flex h-9 w-9 items-center justify-center rounded-sm ${stat.iconBg} shadow-2xs transition-transform duration-300 group-hover:scale-110`}>
                        <Icon className="h-4.5 w-4.5" />
                      </div>
                    </div>

                    <div className="flex items-baseline justify-between mt-1 relative z-10">
                      <h3 className="text-2xl font-extrabold tracking-tight text-foreground">
                        {stat.value}
                      </h3>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-muted text-foreground border border-border">
                        {stat.badge}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground pt-2 border-t border-border/60 relative z-10">
                      <span className="truncate">{stat.subtext}</span>
                      <span className="flex items-center gap-0.5 font-bold text-primary opacity-80 group-hover:opacity-100 transition-opacity">
                        View <ArrowUpRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Secondary row */}
          <div className="grid gap-4 lg:grid-cols-3">
            {/* Recent Signups Table */}
            <Card className="border-border bg-card lg:col-span-2">
              <CardHeader className="flex flex-row items-center justify-between border-b border-border pb-2">
                <div>
                  <CardTitle className="font-semibold text-foreground">
                    Recent Customer Signups
                  </CardTitle>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Latest customer organizations onboarded to the platform
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-primary hover:text-primary hover:bg-muted"
                  onClick={() => router.push("/super-admin/admins")}
                >
                  View all
                </Button>
              </CardHeader>
              <CardContent className="p-0">
                {recentUsers.length === 0 ? (
                  <div className="py-12 text-center">
                    <Users className="mx-auto mb-3 h-10 w-10 text-muted-foreground/40" />
                    <p className="text-xs text-muted-foreground">No customer signups yet</p>
                  </div>
                ) : (
                  <div className="divide-y divide-border">
                    {recentUsers.slice(0, 5).map((u) => (
                      <div key={u.id} className="flex items-center justify-between p-3.5 hover:bg-muted/40 transition-colors">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-xs font-bold text-foreground border border-border">
                            {u.email?.[0]?.toUpperCase() || "A"}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-foreground">{u.name || u.email.split("@")[0]}</p>
                            <p className="truncate text-[11px] text-muted-foreground">{u.email}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <Badge variant="outline" className="text-[10px] uppercase font-bold">
                            {u.plan || "FREE"}
                          </Badge>
                          <span className="text-[11px] text-muted-foreground">{formatRelativeTime(u.createdAt)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Quick Actions Panel */}
            <Card className="border-border bg-card">
              <CardHeader className="border-b border-border pb-2">
                <CardTitle className="font-semibold text-foreground">
                  Quick Actions
                </CardTitle>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Super Admin management shortcuts
                </p>
              </CardHeader>
              <CardContent className="p-3 space-y-2">
                <Button
                  variant="outline"
                  className="w-full justify-start h-10 text-xs font-medium border-border"
                  onClick={() => router.push("/super-admin/admins")}
                >
                  <Users className="mr-2.5 h-4 w-4 text-blue-500" />
                  Manage Customer Accounts ({stats.totalAdmins})
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start h-10 text-xs font-medium border-border"
                  onClick={() => router.push("/super-admin/owners")}
                >
                  <Shield className="mr-2.5 h-4 w-4 text-rose-500" />
                  Super Admin Team ({stats.superAdmins})
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start h-10 text-xs font-medium border-border"
                  onClick={() => router.push("/super-admin/tickets")}
                >
                  <Ticket className="mr-2.5 h-4 w-4 text-emerald-500" />
                  Support Tickets Desk
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start h-10 text-xs font-medium border-border"
                  onClick={() => router.push("/super-admin/notifications")}
                >
                  <MessageCircle className="mr-2.5 h-4 w-4 text-violet-500" />
                  Broadcast Notifications
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </SuperAdminPageBody>
    </SuperAdminLayout>
  );
}
