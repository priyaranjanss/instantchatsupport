"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { isSuperAdmin } from "@/lib/roles";
import Link from "next/link";
import SuperAdminLayout from "@/components/super-admin-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Users, Bot, MessageCircle, DollarSign, TrendingUp, Activity, Shield,
  ArrowUpRight, ArrowDownRight, Clock, Calendar, Zap, AlertCircle, CheckCircle2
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

  const statCards = [
    {
      title: "Total Admins",
      value: stats.totalAdmins,
      change: "+12.5%",
      icon: Users,
      gradient: "from-blue-500 to-cyan-500",
      description: "Paying customers on the platform"
    },
    {
      title: "Total Chatbots",
      value: stats.totalChatbots,
      change: "+18.2%",
      icon: Bot,
      gradient: "from-green-500 to-emerald-500",
      description: "Active chatbots"
    },
    {
      title: "Total Conversations",
      value: stats.totalConversations,
      change: "+23.1%",
      icon: MessageCircle,
      gradient: "from-orange-500 to-red-500",
      description: "All conversations"
    },
    {
      title: "Revenue",
      value: `$${stats.revenue.toLocaleString()}`,
      change: "+15.3%",
      icon: DollarSign,
      gradient: "from-primary to-accent",
      description: "Total revenue"
    },
    {
      title: "Active Subscriptions",
      value: stats.activeSubscriptions || 0,
      change: "+8.2%",
      icon: Activity,
      gradient: "from-primary to-accent",
      description: "Active plans"
    },
    {
      title: "Super Admins",
      value: stats.superAdmins || 0,
      change: "0%",
      icon: Shield,
      gradient: "from-red-500 to-rose-500",
      description: "Platform operators"
    },
  ];

  return (
    <SuperAdminLayout>
      <div className="space-y-6 sm:space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold bg-gradient-to-r from-brand-blue-light to-brand-blue-dark bg-clip-text text-transparent">
              Super Admin Dashboard
            </h1>
            <p className="text-muted-foreground mt-1 sm:mt-2 text-sm sm:text-base lg:text-lg">
              View and manage platform admins, subscriptions, and settings
            </p>
          </div>
          <div className="flex gap-2 sm:gap-3">
            <Button variant="outline" className="font-medium text-xs sm:text-sm">
              Download Report
            </Button>
          </div>
        </div>

        <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 xl:grid-cols-3">
          {statCards.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <Card key={stat.title} className="relative overflow-hidden border-2 hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
                <div className={`absolute inset-0 bg-gradient-to-br ${stat.gradient} opacity-5`} />
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-semibold text-muted-foreground">
                    {stat.title}
                  </CardTitle>
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${stat.gradient} p-2.5 shadow-lg`}>
                    <Icon className="w-full h-full text-white" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold mb-1">{stat.value}</div>
                  <p className="text-xs text-green-600 font-medium">
                    {stat.change} from last month
                  </p>
                  {stat.description && (
                    <p className="text-xs text-muted-foreground mt-1">
                      {stat.description}
                    </p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>

        <Card className="border-2">
          <CardHeader>
            <CardTitle className="text-xl sm:text-2xl">Quick Access</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
              {[
                { title: "Manage Admins", desc: "View and edit all platform admins", gradient: "from-blue-500 to-cyan-500", href: "/super-admin/admins" },
                { title: "Manage Subscriptions", desc: "Control admin subscriptions", gradient: "from-primary to-accent", href: "/super-admin/subscriptions" },
                { title: "Page Editor", desc: "Edit homepage and legal content", gradient: "from-green-500 to-emerald-500", href: "/super-admin/landing-page" },
                { title: "Support Tickets", desc: "Manage admin support requests", gradient: "from-yellow-500 to-orange-500", href: "/super-admin/tickets" },
              ].map((item, i) => (
                <Link
                  key={i}
                  href={item.href}
                  className="group relative p-6 border-2 rounded-xl hover:border-primary transition-all text-left overflow-hidden hover:shadow-lg hover:-translate-y-1 block"
                >
                  <div className={`absolute inset-0 bg-gradient-to-br ${item.gradient} opacity-0 group-hover:opacity-5 transition-opacity`} />
                  <h3 className="font-bold mb-2 text-lg">{item.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {item.desc}
                  </p>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          <Card className="border-2">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg sm:text-xl">Recent Admins</CardTitle>
              <Link href="/super-admin/admins">
                <Button variant="ghost" size="sm">View All</Button>
              </Link>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {recentUsers.length > 0 ? (
                  recentUsers.map((user) => {
                    const daysAgo = Math.floor((Date.now() - new Date(user.createdAt).getTime()) / (1000 * 60 * 60 * 24));
                    const initials = user.name ? user.name.substring(0, 2).toUpperCase() : user.email.substring(0, 2).toUpperCase();
                    return (
                      <div key={user.id} className="flex items-center gap-4 p-3 rounded-lg hover:bg-muted/50 transition-colors">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white font-semibold shrink-0 text-xs">
                          {initials}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold truncate">{user.email}</p>
                          <p className="text-sm text-muted-foreground">{user.plan} Plan</p>
                        </div>
                        <span className="text-xs text-muted-foreground whitespace-nowrap">
                          {daysAgo === 0 ? 'Today' : daysAgo === 1 ? '1 day ago' : `${daysAgo} days ago`}
                        </span>
                      </div>
                    );
                  })
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-4">No recent users</p>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="border-2">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg sm:text-xl">Recent Transactions</CardTitle>
              <Link href="/super-admin/subscriptions">
                <Button variant="ghost" size="sm">View All</Button>
              </Link>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {recentTransactions.length > 0 ? (
                  recentTransactions.map((transaction) => {
                    const planNames: Record<string, string> = {
                      FREE: 'Free Plan',
                      STARTER: 'Starter Plan',
                      PROFESSIONAL: 'Professional Plan',
                      ENTERPRISE: 'Enterprise Plan',
                    };
                    const daysAgo = Math.floor((Date.now() - new Date(transaction.createdAt).getTime()) / (1000 * 60 * 60 * 24));
                    return (
                      <div key={transaction.id} className="flex items-center gap-4 p-3 rounded-lg hover:bg-muted/50 transition-colors">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-green-500 to-emerald-500 flex items-center justify-center shrink-0">
                          <DollarSign className="w-5 h-5 text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold">{planNames[transaction.plan] || transaction.plan}</p>
                          <p className="text-sm text-muted-foreground truncate">{transaction.userEmail}</p>
                        </div>
                        <div className="text-right">
                          <span className="font-bold text-green-600 block">
                            ${transaction.price}
                          </span>
                          <span className="text-xs text-muted-foreground whitespace-nowrap">
                            {daysAgo === 0 ? 'Today' : daysAgo === 1 ? '1 day ago' : `${daysAgo} days ago`}
                          </span>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-4">No recent transactions</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </SuperAdminLayout>
  );
}





