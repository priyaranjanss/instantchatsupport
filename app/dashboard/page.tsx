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
  Plus,
} from "lucide-react";
import { PremiumProtection } from "@/components/route-protection";
import { brand } from "@/tailwind.config";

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
      color: brand.blue,
      href: "/dashboard/chatbots",
    },
    {
      title: "Conversations",
      value: stats.totalConversations,
      icon: MessageCircle,
      color: brand.emerald,
      href: "/dashboard/conversations",
    },
    {
      title: "Active Chats",
      value: stats.activeConversations,
      icon: Users,
      color: brand.orange,
      href: "/dashboard/conversations",
    },
    {
      title: "Total Leads",
      value: stats.totalLeads,
      icon: UserCheck,
      color: brand.pink,
      href: "/dashboard/leads",
    },
  ];

  return (
    <PremiumProtection>
      <DashboardLayout>
        <div className="space-y-6">
          {/* Page header */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-gray-900 sm:text-[1.65rem]">
                Dashboard
              </h1>
              <p className="mt-1 text-sm text-gray-500">
                Your AI support workspace — chatbots, conversations, and leads at a glance.
              </p>
            </div>
            <Button
              onClick={() => router.push("/dashboard/chatbots")}
              className="h-10 rounded-lg bg-gradient-to-r from-brand-cyan-dark to-brand-blue text-white shadow-sm hover:opacity-95"
            >
              <Plus className="mr-2 h-4 w-4" />
              New chatbot
            </Button>
          </div>

          {/* Metric cards */}
          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-28 animate-pulse rounded-xl bg-white border border-gray-100" />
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
                    className="group rounded-xl border border-gray-200/80 bg-white p-5 text-left shadow-sm transition-all hover:border-brand-blue/20 hover:shadow-md"
                  >
                    <div className="flex items-start justify-between">
                      <p className="text-sm font-medium text-gray-500">{stat.title}</p>
                      <div
                        className="flex h-9 w-9 items-center justify-center rounded-lg"
                        style={{ backgroundColor: `${stat.color}14` }}
                      >
                        <Icon className="h-[18px] w-[18px]" style={{ color: stat.color }} />
                      </div>
                    </div>
                    <p className="mt-3 text-3xl font-semibold tracking-tight text-gray-900">
                      {stat.value}
                    </p>
                    <p className="mt-2 flex items-center gap-1 text-xs font-medium text-brand-blue opacity-0 transition-opacity group-hover:opacity-100">
                      View details
                      <ArrowUpRight className="h-3 w-3" />
                    </p>
                  </button>
                );
              })}
            </div>
          )}

          {/* Secondary row */}
          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="border-gray-200/80 bg-white shadow-sm lg:col-span-2">
              <CardHeader className="flex flex-row items-center justify-between border-b border-gray-100 pb-4">
                <div>
                  <CardTitle className="text-base font-semibold text-gray-900">
                    Recent conversations
                  </CardTitle>
                  <p className="mt-0.5 text-sm text-gray-500">
                    Latest customer interactions across your chatbots
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-brand-blue hover:text-brand-blue hover:bg-brand-blue/5"
                  onClick={() => router.push("/dashboard/conversations")}
                >
                  View all
                </Button>
              </CardHeader>
              <CardContent className="p-0">
                {recentConversations.length === 0 ? (
                  <div className="py-14 text-center">
                    <MessageCircle className="mx-auto mb-3 h-10 w-10 text-gray-200" />
                    <p className="text-sm text-gray-500">No conversations yet</p>
                    <p className="mt-1 text-xs text-gray-400">
                      Embed a chatbot to start receiving messages
                    </p>
                  </div>
                ) : (
                  <ul className="divide-y divide-gray-100">
                    {recentConversations.map((conv) => (
                      <li
                        key={conv.id}
                        className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-gray-50/80"
                      >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-blue/10 text-sm font-semibold text-brand-blue">
                          {conv.visitorName?.[0]?.toUpperCase() ||
                            conv.visitorEmail?.[0]?.toUpperCase() ||
                            "?"}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-gray-900">
                            {conv.visitorName || conv.visitorEmail || "Anonymous"}
                          </p>
                          <p className="truncate text-xs text-gray-500">
                            {conv.messages?.[conv.messages.length - 1]?.content ||
                              "No messages yet"}
                          </p>
                        </div>
                        <div className="hidden shrink-0 items-center gap-3 sm:flex">
                          <Badge
                            variant="outline"
                            className={
                              conv.isResolved
                                ? "border-gray-200 bg-gray-50 text-gray-600"
                                : "border-emerald-200 bg-emerald-50 text-emerald-700"
                            }
                          >
                            {conv.isResolved ? "Resolved" : "Active"}
                          </Badge>
                          <span className="text-xs text-gray-400 whitespace-nowrap">
                            {formatRelativeTime(conv.updatedAt)}
                          </span>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          className="shrink-0 h-8 rounded-lg border-gray-200 text-xs"
                          onClick={() =>
                            router.push(`/dashboard/conversations?id=${conv.id}`)
                          }
                        >
                          Open
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            <Card className="border-gray-200/80 bg-white shadow-sm">
              <CardHeader className="border-b border-gray-100 pb-4">
                <CardTitle className="text-base font-semibold text-gray-900">
                  Quick actions
                </CardTitle>
                <p className="mt-0.5 text-sm text-gray-500">Common tasks to get started</p>
              </CardHeader>
              <CardContent className="space-y-2 pt-4">
                {[
                  { label: "Manage chatbots", href: "/dashboard/chatbots", icon: Bot },
                  { label: "Train knowledge base", href: "/dashboard/training", icon: TrendingUp },
                  { label: "Customize widget", href: "/dashboard/customization", icon: MessageCircle },
                  { label: "View analytics", href: "/dashboard/analytics", icon: TrendingUp },
                ].map(({ label, href, icon: Icon }) => (
                  <button
                    key={href}
                    type="button"
                    onClick={() => router.push(href)}
                    className="flex w-full items-center gap-3 rounded-lg border border-gray-100 px-3 py-2.5 text-left text-sm font-medium text-gray-700 transition-colors hover:border-brand-blue/20 hover:bg-brand-blue/5 hover:text-brand-blue"
                  >
                    <Icon className="h-4 w-4 text-gray-400" />
                    {label}
                    <ArrowUpRight className="ml-auto h-3.5 w-3.5 text-gray-300" />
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
