"use client";

import { useEffect, useState } from "react";
import DashboardLayout from "@/components/dashboard-layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PremiumProtection } from "@/components/route-protection";
import { BarChart3, TrendingUp, MessageCircle, Clock, UserCheck, DollarSign, Target, Sparkles } from "lucide-react";

export default function AnalyticsPage() {
  const [stats, setStats] = useState({
    totalMessages: 0,
    avgResponseTime: 0,
    satisfactionRate: 0,
    activeChats: 0,
    peakHours: [] as { hour: number; count: number }[],
    topQuestions: [] as { question: string; count: number }[],
    performance: {
      successful: 0,
      transferred: 0,
      unresolved: 0,
    },
    previousPeriod: {
      totalMessages: 0,
      avgResponseTime: 0,
      satisfactionRate: 0,
    },
  });
  const [leadStats, setLeadStats] = useState({
    totalLeads: 0,
    convertedLeads: 0,
    estimatedValue: 0,
    avgConfidence: 0,
    byStatus: {} as Record<string, number>,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
    fetchLeadStats();
  }, []);

  const fetchAnalytics = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("/api/analytics?days=30", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch (error) {
      console.error("Analytics fetch error:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchLeadStats = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch("/api/leads/stats", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setLeadStats(data);
      }
    } catch (error) {
      console.error("Lead stats fetch error:", error);
    }
  };

  // Response time'i formatla
  const formatResponseTime = (seconds: number): string => {
    if (seconds < 60) {
      return `${Math.round(seconds)} sn`;
    } else if (seconds < 3600) {
      return `${(seconds / 60).toFixed(1)} dk`;
    } else {
      return `${(seconds / 3600).toFixed(1)} saat`;
    }
  };

  // Calculate percentage change
  const calculateChange = (current: number, previous: number): number => {
    if (previous === 0) return current > 0 ? 100 : 0;
    return ((current - previous) / previous) * 100;
  };

  // Find maximum value for peak hours
  const maxPeakCount =
    stats.peakHours.length > 0
      ? Math.max(...stats.peakHours.map((h) => h.count), 1)
      : 1;

  return (
    <PremiumProtection>
      <DashboardLayout>
        <div className="space-y-6 sm:space-y-8">
          <div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold">Analytics & Reports</h1>
            <p className="text-muted-foreground text-sm sm:text-base mt-1">
              View your chatbot performance and metrics
            </p>
          </div>

          {loading ? (
            <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4">
              {[...Array(4)].map((_, i) => (
                <Card key={i}>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-xs sm:text-sm font-medium">Loading...</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-xl sm:text-2xl font-bold">-</div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">
                    Total Messages
                  </CardTitle>
                  <MessageCircle className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.totalMessages.toLocaleString()}</div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {(() => {
                      const change = calculateChange(
                        stats.totalMessages,
                        stats.previousPeriod.totalMessages
                      );
                      return change !== 0 ? (
                        <span className={change > 0 ? "text-green-600" : "text-red-600"}>
                          {change > 0 ? "+" : ""}
                          {change.toFixed(1)}%
                        </span>
                      ) : (
                        <span>No change</span>
                      );
                    })()}{" "}
                    from previous period
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">
                    Avg. Response Time
                  </CardTitle>
                  <Clock className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {formatResponseTime(stats.avgResponseTime)}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {(() => {
                      const change = calculateChange(
                        stats.avgResponseTime,
                        stats.previousPeriod.avgResponseTime
                      );
                      const diff = stats.avgResponseTime - stats.previousPeriod.avgResponseTime;
                      return change !== 0 ? (
                        <span className={change < 0 ? "text-green-600" : "text-red-600"}>
                          {change < 0 ? "-" : "+"}
                          {formatResponseTime(Math.abs(diff))}
                        </span>
                      ) : (
                        <span>No change</span>
                      );
                    })()}{" "}
                    from previous period
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">
                    Satisfaction Rate
                  </CardTitle>
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {stats.satisfactionRate.toFixed(1)}%
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {(() => {
                      const change = calculateChange(
                        stats.satisfactionRate,
                        stats.previousPeriod.satisfactionRate
                      );
                      return change !== 0 ? (
                        <span className={change > 0 ? "text-green-600" : "text-red-600"}>
                          {change > 0 ? "+" : ""}
                          {change.toFixed(1)}%
                        </span>
                      ) : (
                        <span>No change</span>
                      );
                    })()}{" "}
                    from previous period
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Active Chats</CardTitle>
                  <BarChart3 className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.activeChats}</div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Currently ongoing
                  </p>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Lead Management Stats */}
          <div>
            <h2 className="text-xl sm:text-2xl font-bold mb-3 sm:mb-4">Lead Management</h2>
            <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Leads</CardTitle>
                  <UserCheck className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{leadStats.totalLeads}</div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Captured by AI
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Converted</CardTitle>
                  <Target className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{leadStats.convertedLeads}</div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {leadStats.totalLeads > 0
                      ? `${((leadStats.convertedLeads / leadStats.totalLeads) * 100).toFixed(1)}% conversion rate`
                      : "No leads yet"}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Est. Value</CardTitle>
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    ${(leadStats.estimatedValue || 0).toLocaleString()}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Total estimated value
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">AI Confidence</CardTitle>
                  <Sparkles className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{leadStats.avgConfidence || 0}%</div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Average confidence score
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Peak Hours</CardTitle>
              <CardDescription>
                When your chatbot is used most frequently (hourly message distribution)
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px] flex flex-col justify-end">
                <div className="flex gap-1 h-full items-end justify-between">
                  {stats.peakHours.map((hour) => (
                    <div key={hour.hour} className="flex flex-col items-center flex-1">
                      <div
                        className="w-full bg-primary rounded-t hover:bg-primary/80 transition-colors cursor-pointer"
                        style={{
                          height: `${(hour.count / maxPeakCount) * 100}%`,
                          minHeight: hour.count > 0 ? "4px" : "0",
                        }}
                        title={`${hour.hour}:00 - ${hour.hour + 1}:00: ${hour.count} messages`}
                      />
                      <span className="text-[10px] text-muted-foreground mt-1">
                        {hour.hour}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="mt-4 text-sm text-muted-foreground text-center">
                  Peak hour:{" "}
                  {(() => {
                    if (stats.peakHours.length === 0) {
                      return "No data yet";
                    }
                    const peak = stats.peakHours.reduce(
                      (max, h) => (h.count > max.count ? h : max),
                      stats.peakHours[0]
                    );
                    return peak.count > 0
                      ? `${peak.hour}:00 (${peak.count} messages)`
                      : "No data yet";
                  })()}
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base sm:text-lg">Most Frequently Asked Questions</CardTitle>
                <CardDescription className="text-xs sm:text-sm">
                  Top 5 questions asked by users
                </CardDescription>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="text-center text-muted-foreground py-8">
                    Loading...
                  </div>
                ) : stats.topQuestions.length > 0 ? (
                  <div className="space-y-4">
                    {stats.topQuestions.map((item, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between p-2 rounded hover:bg-muted transition-colors"
                      >
                        <p className="text-sm flex-1 pr-4">{item.question}</p>
                        <span className="text-xs font-medium text-primary">
                          {item.count}x
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center text-muted-foreground py-8">
                    Not enough data yet
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base sm:text-lg">Chatbot Performance</CardTitle>
                <CardDescription className="text-xs sm:text-sm">
                  Conversation resolution status distribution
                </CardDescription>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="text-center text-muted-foreground py-8">
                    Loading...
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm">Successfully Resolved</span>
                        <span className="text-sm font-medium">
                          {stats.performance.successful}%
                        </span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div
                          className="bg-green-500 h-2 rounded-full transition-all"
                          style={{ width: `${stats.performance.successful}%` }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm">Transferred to Live Support</span>
                        <span className="text-sm font-medium">
                          {stats.performance.transferred}%
                        </span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div
                          className="bg-orange-500 h-2 rounded-full transition-all"
                          style={{ width: `${stats.performance.transferred}%` }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm">Unresolved</span>
                        <span className="text-sm font-medium">
                          {stats.performance.unresolved}%
                        </span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div
                          className="bg-red-500 h-2 rounded-full transition-all"
                          style={{ width: `${stats.performance.unresolved}%` }}
                        />
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </DashboardLayout>
    </PremiumProtection>
  );
}




