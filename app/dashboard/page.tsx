"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Bot,
  MessageCircle,
  Users,
  TrendingUp,
  UserCheck,
  ArrowUpRight,
} from "lucide-react";
import { PremiumProtection } from "@/components/route-protection";

export default function DashboardPage() {
  const router = useRouter();
  const [stats, setStats] = useState({
    totalChatbots: 0,
    totalConversations: 0,
    activeConversations: 0,
    totalMessages: 0,
    totalLeads: 0,
  });
  const [loading, setLoading] = useState(true);
  const [recentConversations, setRecentConversations] = useState<any[]>([]);

  useEffect(() => {
    fetchStats();
    fetchRecentConversations();
  }, []);

  const fetchStats = async () => {
    try {
      const token = localStorage.getItem("token");
      const [chatbotsRes, conversationsRes, leadsRes] = await Promise.all([
        fetch("/api/chatbots", { headers: { Authorization: `Bearer ${token}` } }),
        fetch("/api/conversations", { headers: { Authorization: `Bearer ${token}` } }),
        fetch("/api/leads", { headers: { Authorization: `Bearer ${token}` } }),
      ]);

      const chatbots = await chatbotsRes.json();
      const conversations = await conversationsRes.json();
      const leads = await leadsRes.json();

      const conversationsArray = Array.isArray(conversations) ? conversations : [];
      const chatbotsArray = Array.isArray(chatbots) ? chatbots : [];

      const totalMessages = conversationsArray.reduce(
        (sum: number, conv: any) => sum + (conv._count?.messages || 0),
        0
      );

      setStats({
        totalChatbots: chatbotsArray.length,
        totalConversations: conversationsArray.length,
        activeConversations: conversationsArray.filter((c: any) => !c.isResolved).length,
        totalMessages,
        totalLeads: Array.isArray(leads) ? leads.length : 0,
      });
    } catch (error) {
      console.error("Stats fetch error:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchRecentConversations = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("/api/conversations", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      const list = Array.isArray(data) ? data : (data?.conversations ?? data?.data ?? []);
      setRecentConversations(
        list
          .sort((a: any, b: any) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
          .slice(0, 5)
      );
    } catch (error) {
      console.error("Recent conversations fetch error:", error);
    }
  };

  const formatRelativeTime = (date: string) => {
    const diffMins = Math.floor((Date.now() - new Date(date).getTime()) / 60000);
    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${Math.floor(diffHours / 24)}d ago`;
  };

  const statCards = [
    {
      title: "Total Chatbots",
      value: stats.totalChatbots,
      icon: Bot,
      href: "/dashboard/chatbots",
    },
    {
      title: "Conversations",
      value: stats.totalConversations,
      icon: MessageCircle,
      href: "/dashboard/conversations",
    },
    {
      title: "Active Chats",
      value: stats.activeConversations,
      icon: Users,
      href: "/dashboard/conversations",
    },
    {
      title: "Total Leads",
      value: stats.totalLeads,
      icon: UserCheck,
      href: "/dashboard/leads",
    },
  ];

  return (
    <PremiumProtection>
      <DashboardLayout
        title="Dashboard"
        description="Your AI support workspace — chatbots, conversations, and leads at a glance."

      >
        <div className="space-y-4">
          {/* Metric cards */}
          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-28 animate-pulse rounded-xl bg-card border border-border" />
              ))}
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[
                {
                  title: "Total Chatbots",
                  value: stats.totalChatbots,
                  icon: Bot,
                  href: "/dashboard/chatbots",
                  gradient: "from-blue-500/10 via-indigo-500/5 to-transparent border-blue-500/20 text-blue-600 dark:text-blue-400",
                  iconBg: "bg-blue-500/10 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400",
                  badge: "Configured",
                  subtext: "Deployed AI Assistants",
                },
                {
                  title: "Conversations",
                  value: stats.totalConversations,
                  icon: MessageCircle,
                  href: "/dashboard/conversations",
                  gradient: "from-violet-500/10 via-purple-500/5 to-transparent border-violet-500/20 text-violet-600 dark:text-violet-400",
                  iconBg: "bg-violet-500/10 text-violet-600 dark:bg-violet-500/20 dark:text-violet-400",
                  badge: `${stats.totalMessages} msgs`,
                  subtext: "Customer Dialogs",
                },
                {
                  title: "Active Chats",
                  value: stats.activeConversations,
                  icon: Users,
                  href: "/dashboard/conversations",
                  gradient: "from-emerald-500/10 via-teal-500/5 to-transparent border-emerald-500/20 text-emerald-600 dark:text-emerald-400",
                  iconBg: "bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400",
                  badge: "Live",
                  subtext: "Ongoing Interactions",
                },
                {
                  title: "Total Leads",
                  value: stats.totalLeads,
                  icon: UserCheck,
                  href: "/dashboard/leads",
                  gradient: "from-amber-500/10 via-orange-500/5 to-transparent border-amber-500/20 text-amber-600 dark:text-amber-400",
                  iconBg: "bg-amber-500/10 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400",
                  badge: "CRM",
                  subtext: "Auto-captured Leads",
                },
              ].map((stat, i) => {
                const Icon = stat.icon;
                return (
                  <button
                    key={stat.title}
                    type="button"
                    onClick={() => router.push(stat.href)}
                    className="group relative overflow-hidden rounded-xl border border-border bg-card p-4 text-left transition-all duration-300 hover:shadow-md hover:border-primary/40 hover:-translate-y-0.5"
                  >
                    <div className={`absolute top-0 right-0 w-24 h-24 bg-gradient-to-br ${stat.gradient} opacity-40 rounded-bl-full pointer-events-none transition-transform duration-300 group-hover:scale-110`} />

                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        {stat.title}
                      </span>
                      <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${stat.iconBg} transition-transform duration-300 group-hover:scale-110`}>
                        <Icon className="h-4 w-4" />
                      </div>
                    </div>

                    <div className="flex items-baseline justify-between mt-1">
                      <h3 className="text-2xl font-extrabold tracking-tight text-foreground">
                        {stat.value}
                      </h3>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-muted text-foreground border border-border">
                        {stat.badge}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground pt-2 border-t border-border/60">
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
            <Card className="border-border bg-card lg:col-span-2">
              <CardHeader className="flex flex-row items-center justify-between border-b border-border pb-2">
                <div>
                  <CardTitle className="font-semibold text-foreground">
                    Recent conversations
                  </CardTitle>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Latest customer interactions across your chatbots
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-primary hover:text-primary hover:bg-muted"
                  onClick={() => router.push("/dashboard/conversations")}
                >
                  View all
                </Button>
              </CardHeader>
              <CardContent className="p-0">
                {recentConversations.length === 0 ? (
                  <div className="py-14 text-center">
                    <MessageCircle className="mx-auto mb-3 h-10 w-10 text-gray-200" />
                    <p className="text-xs text-muted-foreground">No conversations yet</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Embed a chatbot to start receiving messages
                    </p>
                  </div>
                ) : (
                  <ul className="divide-y divide-border">
                    {recentConversations.map((conv) => (
                      <li
                        key={conv.id}
                        className="flex items-center gap-4 px-5 py-3 transition-colors hover:bg-muted/40"
                      >
                        {/* Column 1: Rounded Avatar Circle */}
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted border border-border text-xs font-bold text-foreground">
                          {conv.visitorName?.[0]?.toUpperCase() ||
                            conv.visitorEmail?.[0]?.toUpperCase() ||
                            "?"}
                        </div>

                        {/* Column 2: Visitor Name & Last Message */}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold text-foreground">
                            {conv.visitorName || conv.visitorEmail || "Anonymous"}
                          </p>
                          <p className="truncate text-xs text-muted-foreground mt-0.5">
                            {conv.messages?.[conv.messages.length - 1]?.content ||
                              "No messages yet"}
                          </p>
                        </div>

                        {/* Column 3: Active / Resolved Status Badge */}
                        <div className="hidden sm:block w-24 shrink-0 text-center">
                          <Badge
                            variant="outline"
                            className={`text-[10px] font-bold px-2.5 py-0.5 ${
                              conv.isResolved
                                ? "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/30"
                                : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                            }`}
                          >
                            {conv.isResolved ? "RESOLVED" : "ACTIVE"}
                          </Badge>
                        </div>

                        {/* Column 4: Time */}
                        <div className="hidden sm:block w-20 shrink-0 text-right text-xs text-muted-foreground whitespace-nowrap font-medium">
                          {formatRelativeTime(conv.updatedAt)}
                        </div>

                        {/* Column 5: Open Chat Button */}
                        <div className="shrink-0">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 text-xs font-bold px-3 border-border hover:bg-muted"
                            onClick={() =>
                              router.push(`/dashboard/conversations?id=${conv.id}`)
                            }
                          >
                            Open Chat
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            <Card className="border-border bg-card">
              <CardHeader className="flex flex-row items-center justify-between border-b border-border pb-2">
                <div>
                  <CardTitle className="font-semibold text-foreground">
                    Quick actions
                  </CardTitle>
                  <p className="mt-0.5 text-xs text-muted-foreground">Common tasks to get started</p>
                </div>
              </CardHeader>
              <CardContent className="space-y-2 pt-4">
                {[
                  { label: "Manage chatbots", href: "/dashboard/chatbots", icon: Bot },
                  { label: "Train knowledge base", href: "/dashboard/training", icon: TrendingUp },
                  { label: "View analytics", href: "/dashboard/analytics", icon: TrendingUp },
                ].map(({ label, href, icon: Icon }) => (
                  <button
                    key={href}
                    type="button"
                    onClick={() => router.push(href)}
                    className="flex w-full items-center gap-3 rounded-sm border border-border bg-card px-3 py-2.5 text-left text-sm font-medium text-foreground transition-colors hover:border-primary/30 hover:bg-muted hover:text-primary"
                  >
                    <Icon className="h-4 w-4 text-muted-foreground" />
                    {label}
                    <ArrowUpRight className="ml-auto h-3.5 w-3.5 text-muted-foreground" />
                  </button>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      </DashboardLayout>
    </PremiumProtection>
  );
}


