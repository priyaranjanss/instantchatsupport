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
  Users, Bot, MessageCircle, DollarSign, Activity, Shield,
} from "lucide-react";
import { brand } from "@/tailwind.config";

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

  useEffect(() => {
    // Check admin role
    const token = localStorage.getItem("token");
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split(".")[1]));
        if (!isSuperAdmin(payload.role)) {
          router.push("/login");
          return;
        }
      } catch (error) {
        router.push("/login");
        return;
      }
    } else {
      router.push("/login");
      return;
    }

    fetchSuperAdminStats();
  }, [router]);

  const fetchSuperAdminStats = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch("/api/super-admin/stats", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setStats(data);
        setRecentUsers(data.recentUsers || []);
        setRecentTransactions(data.recentTransactions || []);
      } else {
        // Fallback to mock data if API fails
        setStats({
          totalAccounts: 0,
          totalAdmins: 0,
          superAdmins: 0,
          totalChatbots: 0,
          totalConversations: 0,
          revenue: 0,
          activeSubscriptions: 0,
        });
      }
    } catch (error) {
      console.error("Error fetching admin stats:", error);
      // Fallback to mock data
      setStats({
        totalAccounts: 0,
        totalAdmins: 0,
        superAdmins: 0,
        totalChatbots: 0,
        totalConversations: 0,
        revenue: 0,
        activeSubscriptions: 0,
      });
    }
  };

  return (
    <SuperAdminLayout
      title="Dashboard"
      description="Platform overview — admins, subscriptions, and revenue."
    >
      <SuperAdminPageBody>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[
            { title: "Total Admins", value: stats.totalAdmins, icon: Users, color: "#436CF4", description: "Paying customers on the platform" },
            { title: "Total Chatbots", value: stats.totalChatbots, icon: Bot, color: "#10B981", description: "Active chatbots" },
            { title: "Total Conversations", value: stats.totalConversations, icon: MessageCircle, color: "#F59E0B", description: "All conversations" },
            { title: "Revenue", value: `$${stats.revenue.toLocaleString()}`, icon: DollarSign, color: "#436CF4", description: "Total revenue" },
            { title: "Active Subscriptions", value: stats.activeSubscriptions || 0, icon: Activity, color: "#8B5CF6", description: "Active plans" },
            { title: "Super Admins", value: stats.superAdmins || 0, icon: Shield, color: "#EF4444", description: "Platform operators" },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.title} className="rounded-md border border-gray-200/80 bg-white p-4 shadow-sm">
                <div className="flex items-start justify-between">
                  <p className="text-xs font-medium text-gray-500">{stat.title}</p>
                  <div
                    className="flex h-9 w-9 items-center justify-center rounded-full"
                    style={{ backgroundColor: `${stat.color}30` }}
                  >
                    <Icon className="h-[18px] w-[18px]" style={{ color: stat.color }} />
                  </div>
                </div>
                <p className="mt-3 text-2xl font-semibold tracking-tight text-gray-900">{stat.value}</p>
                <p className="mt-1 text-[11px] text-gray-400">{stat.description}</p>
              </div>
            );
          })}
        </div>

        <Card className="border-gray-200/80 bg-white shadow-sm">
          <CardHeader className="border-b border-gray-100 pb-4">
            <CardTitle className="text-sm font-semibold text-gray-900">Quick access</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2 pt-4 sm:grid-cols-2">
            {[
              { title: "Super Admins", href: "/super-admin/owners" },
              { title: "Manage Admins", href: "/super-admin/admins" },
              { title: "Support Tickets", href: "/super-admin/tickets" },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-md border border-gray-100 px-4 py-3 text-xs font-medium text-gray-700 transition-colors hover:border-brand-blue/20 hover:bg-brand-blue/5 hover:text-brand-blue"
              >
                {item.title}
              </Link>
            ))}
          </CardContent>
        </Card>

        <div className="grid gap-4 md:grid-cols-2">
          <Card className="border-gray-200/80 bg-white shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between border-b border-gray-100 pb-4">
              <CardTitle className="text-sm font-semibold text-gray-900">Recent admins</CardTitle>
              <Link href="/super-admin/admins"><Button variant="ghost" size="sm" className="text-brand-blue">View all</Button></Link>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="space-y-2">
                {recentUsers.length > 0 ? (
                  recentUsers.map((user) => {
                    const daysAgo = Math.floor((Date.now() - new Date(user.createdAt).getTime()) / (1000 * 60 * 60 * 24));
                    return (
                      <div key={user.id} className="flex items-center gap-3 rounded-md px-2 py-2.5 hover:bg-gray-50">
                        <div
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                          style={{ backgroundColor: `${brand.blue}30` }}
                        >
                          <Users className="h-[18px] w-[18px]" style={{ color: brand.blue }} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-medium text-gray-900">{user.email}</p>
                          <p className="text-[11px] text-gray-500">{user.plan} plan</p>
                        </div>
                        <span className="text-[11px] text-gray-400">{daysAgo === 0 ? "Today" : `${daysAgo}d ago`}</span>
                      </div>
                    );
                  })
                ) : (
                  <p className="py-6 text-center text-xs text-gray-500">No recent users</p>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="border-gray-200/80 bg-white shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between border-b border-gray-100 pb-4">
              <CardTitle className="text-sm font-semibold text-gray-900">Recent transactions</CardTitle>
              <Link href="/super-admin/admins"><Button variant="ghost" size="sm" className="text-brand-blue">View all</Button></Link>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="space-y-2">
                {recentTransactions.length > 0 ? (
                  recentTransactions.map((transaction) => {
                    const daysAgo = Math.floor((Date.now() - new Date(transaction.createdAt).getTime()) / (1000 * 60 * 60 * 24));
                    return (
                      <div key={transaction.id} className="flex items-center gap-3 rounded-md px-2 py-2.5 hover:bg-gray-50">
                        <div
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                          style={{ backgroundColor: `${brand.emerald}30` }}
                        >
                          <DollarSign className="h-[18px] w-[18px]" style={{ color: brand.emerald }} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium text-gray-900">{transaction.plan}</p>
                          <p className="truncate text-[11px] text-gray-500">{transaction.userEmail}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs font-semibold" style={{ color: brand.emerald }}>${transaction.price}</p>
                          <p className="text-[11px] text-gray-400">{daysAgo === 0 ? "Today" : `${daysAgo}d ago`}</p>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <p className="py-6 text-center text-xs text-gray-500">No recent transactions</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </SuperAdminPageBody>
    </SuperAdminLayout>
  );
}







