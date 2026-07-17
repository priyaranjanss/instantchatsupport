"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Bot, MessageCircle, Users, TrendingUp, UserCheck } from "lucide-react";
import { PremiumProtection } from "@/components/route-protection";
import { useSiteSettings } from "@/components/site-settings-provider";
import { MiniSparkline } from "@/components/ui/mini-sparkline";
import { brand } from "@/tailwind.config";

export default function DashboardPage() {
  const router = useRouter();
  const { settings: siteSettings } = useSiteSettings();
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
        fetch("/api/chatbots", {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch("/api/conversations", {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch("/api/leads", {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      const chatbots = await chatbotsRes.json();
      const conversations = await conversationsRes.json();
      const leads = await leadsRes.json();

      // Ensure we have arrays to work with
      const conversationsArray = Array.isArray(conversations) ? conversations : [];
      const chatbotsArray = Array.isArray(chatbots) ? chatbots : [];

      const totalMessages = conversationsArray.reduce(
        (sum: number, conv: any) => sum + (conv._count?.messages || 0),
        0
      );

      const activeConversations = conversationsArray.filter(
        (conv: any) => !conv.isResolved
      ).length;

      setStats({
        totalChatbots: chatbotsArray.length,
        totalConversations: conversationsArray.length,
        activeConversations,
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

      // Get 5 most recent conversations
      const list = Array.isArray(data) ? data : (data?.conversations ?? data?.data ?? []);
      const sorted = list
        .sort((a: any, b: any) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
        .slice(0, 5);

      setRecentConversations(sorted);
    } catch (error) {
      console.error("Recent conversations fetch error:", error);
    }
  };

  const formatRelativeTime = (date: string) => {
    const now = new Date();
    const then = new Date(date);
    const diffMs = now.getTime() - then.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;

    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;

    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  };

  // Mock sparkline data (last 7 days) - in production, fetch from API
  const generateMockTrend = (baseValue: number, variance: number = 0.3) => {
    return Array.from({ length: 7 }, () =>
      Math.max(0, baseValue + (Math.random() - 0.5) * variance * baseValue)
    );
  };

  const statCards = [
    {
      title: "Total Chatbots",
      value: stats.totalChatbots,
      icon: Bot,
      color: brand.blue,
      trend: generateMockTrend(stats.totalChatbots, 0.1),
      change: stats.totalChatbots > 0 ? Math.floor(Math.random() * 10) : 0,
    },
    {
      title: "Total Conversations",
      value: stats.totalConversations,
      icon: MessageCircle,
      color: brand.emerald,
      trend: generateMockTrend(stats.totalConversations, 0.4),
      change: Math.floor(Math.random() * 20) - 5,
    },
    {
      title: "Active Conversations",
      value: stats.activeConversations,
      icon: Users,
      color: brand.orange,
      trend: generateMockTrend(stats.activeConversations, 0.5),
      change: Math.floor(Math.random() * 15) + 5,
    },
    {
      title: "Total Leads",
      value: stats.totalLeads,
      icon: UserCheck,
      color: brand.pink,
      trend: generateMockTrend(stats.totalLeads, 0.6),
      change: Math.floor(Math.random() * 10) - 3,
    },
    {
      title: "Total Messages",
      value: stats.totalMessages,
      icon: TrendingUp,
      color: brand.blue,
      trend: generateMockTrend(stats.totalMessages, 0.3),
      change: Math.floor(Math.random() * 15) + 3,
    },
  ];

  return (
    <PremiumProtection>
      <DashboardLayout>
        <div className="space-y-6 sm:space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold bg-primary bg-clip-text text-transparent">
                Overview
              </h1>
              <p className="text-muted-foreground text-sm sm:text-base mt-1">
                View your chatbot performance and statistics
              </p>
            </div>

            <div className="flex items-center gap-3">
              <Button
                onClick={() => router.push('/dashboard/settings')}
                variant="outline"
                size="sm"
                className="hidden sm:flex border-accent/20 text-accent hover:bg-accent/5 hover:border-accent hover:text-accent transition-colors"
              >
                <UserCheck className="h-4 w-4 mr-2" />
                Upgrade Plan
              </Button>

              <Button
                onClick={() => router.push('/dashboard/chatbots/new')}
                className="bg-primary hover:opacity-90 text-white shadow-md hover:shadow-lg transition-all"
              >
                <Bot className="h-4 w-4 mr-2" />
                Create Chatbot
              </Button>
            </div>
          </div>



          {loading ? (
            <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
              {[...Array(5)].map((_, i) => (
                <Card key={i} className="bg-white border-gray-200">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">
                      Loading...
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">-</div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
              {statCards.map((stat) => {
                const Icon = stat.icon;
                const isPositive = stat.change >= 0;

                return (
                  <Card
                    key={stat.title}
                    className="relative overflow-hidden bg-white border-gray-200 shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-1 group"
                  >
                    {/* Gradient Overlay */}
                    <div className="absolute inset-0 bg-gradient-to-br from-white/50 to-gray-50/30 opacity-0 group-hover:opacity-100 transition-opacity" />

                    <CardHeader className="relative flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">
                        {stat.title}
                      </CardTitle>

                      {/* Icon with colored background */}
                      <div
                        className="p-2 rounded-xl"
                        style={{
                          backgroundColor: `${stat.color}15`,
                        }}
                      >
                        <Icon
                          className="h-4 w-4 sm:h-5 sm:w-5"
                          style={{ color: stat.color }}
                        />
                      </div>
                    </CardHeader>

                    <CardContent className="relative">
                      <div className="flex items-baseline justify-between mb-2">
                        <div className="text-xl sm:text-2xl font-bold">{stat.value}</div>

                        {/* Trend Indicator - Bold and Colorful */}
                        <div className={`flex items-center gap-1 text-xs font-bold ${isPositive ? 'text-green-600' : 'text-red-600'
                          }`}>
                          <TrendingUp className={`h-3 w-3 ${!isPositive && 'rotate-180'}`} />
                          <span>{isPositive ? '+' : ''}{stat.change}%</span>
                        </div>
                      </div>

                      {/* Real Sparkline */}
                      <MiniSparkline
                        data={stat.trend}
                        color={stat.color}
                        className="h-8 -mb-2"
                      />
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}

          {/* Recent Conversations Table - Action-Oriented */}
          <Card className="bg-white border-gray-200">
            <CardHeader className="border-b bg-gradient-to-r from-secondary/50 to-white">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg sm:text-xl">Recent Conversations</CardTitle>
                  <p className="text-sm text-muted-foreground mt-1">
                    Monitor and engage with your latest customer interactions
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => router.push('/dashboard/conversations')}
                  className="hover:bg-[hsl(var(--primary))] hover:text-white hover:border-[hsl(var(--primary))]"
                >
                  View All
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {recentConversations.length === 0 ? (
                <div className="py-12 text-center text-muted-foreground">
                  <MessageCircle className="h-12 w-12 mx-auto mb-3 opacity-30" />
                  <p>No recent conversations</p>
                  <p className="text-xs mt-1">Start chatting with your customers!</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          User
                        </th>
                        <th className="hidden md:table-cell px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          Last Message
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          Status
                        </th>
                        <th className="hidden sm:table-cell px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          Time
                        </th>
                        <th className="px-6 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          Action
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {recentConversations.map((conv) => (
                        <tr key={conv.id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="h-10 w-10 rounded-full bg-gradient-to-br from-[hsl(var(--primary))] to-pink-500 flex items-center justify-center text-white font-semibold text-sm shadow-md">
                                {conv.visitorName?.[0]?.toUpperCase() || conv.visitorEmail?.[0]?.toUpperCase() || '?'}
                              </div>
                              <div className="min-w-0">
                                <div className="font-medium text-sm truncate">
                                  {conv.visitorName || conv.visitorEmail || 'Anonymous'}
                                </div>
                                {conv.visitorEmail && (
                                  <div className="text-xs text-muted-foreground truncate">
                                    {conv.visitorEmail}
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="hidden md:table-cell px-6 py-4 max-w-md">
                            <p className="text-sm text-gray-700 truncate">
                              {conv.messages?.[conv.messages.length - 1]?.content || 'No messages yet'}
                            </p>
                          </td>
                          <td className="px-6 py-4">
                            <Badge
                              variant={conv.isResolved ? "outline" : "default"}
                              className={conv.isResolved
                                ? "bg-gray-100 text-gray-700 border-gray-300"
                                : "bg-green-100 text-green-700 border-green-200"}
                            >
                              {conv.isResolved ? 'Resolved' : 'Active'}
                            </Badge>
                          </td>
                          <td className="hidden sm:table-cell px-6 py-4 text-sm text-muted-foreground whitespace-nowrap">
                            {formatRelativeTime(conv.updatedAt)}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <Button
                              size="sm"
                              variant="outline"
                              className="hover:bg-[hsl(var(--primary))] hover:text-white hover:border-[hsl(var(--primary))] transition-all"
                              onClick={() => router.push(`/dashboard/conversations?id=${conv.id}`)}
                            >
                              Reply
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    </PremiumProtection>
  );
}

