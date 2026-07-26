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

  const formatResponseTime = (seconds: number): string => {
    if (seconds < 60) {
      return `${Math.round(seconds)} sn`;
    } else if (seconds < 3600) {
      return `${(seconds / 60).toFixed(1)} dk`;
    } else {
      return `${(seconds / 3600).toFixed(1)} saat`;
    }
  };

  const calculateChange = (current: number, previous: number): number => {
    if (previous === 0) return current > 0 ? 100 : 0;
    return ((current - previous) / previous) * 100;
  };

  const maxPeakCount =
    stats.peakHours.length > 0
      ? Math.max(...stats.peakHours.map((h) => h.count), 1)
      : 1;

  return (
    <PremiumProtection>
      <DashboardLayout
        title="Analytics & Reports"
        description="View your chatbot performance and metrics"
      >
        <div className="space-y-4">
          {loading ? (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {[...Array(4)].map((_, i) => (
                <div
                  key={i}
                  className="h-24 animate-pulse rounded-lg border border-gray-100 bg-white"
                />
              ))}
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <Card className="border-gray-200/80 bg-white shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-gray-500">
                    Total Messages
                  </CardTitle>
                  <MessageCircle className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-size-stat">{stats.totalMessages.toLocaleString()}</div>
                  <p className="mt-1 text-xs text-muted-foreground">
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

              <Card className="border-gray-200/80 bg-white shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-gray-500">
                    Avg. Response Time
                  </CardTitle>
                  <Clock className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-size-stat">
                    {formatResponseTime(stats.avgResponseTime)}
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {(() => {
                      const change = calculateChange(
                        stats.avgResponseTime,
                        stats.previousPeriod.avgResponseTime
                      );
                      const diff =
                        stats.avgResponseTime - stats.previousPeriod.avgResponseTime;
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

              <Card className="border-gray-200/80 bg-white shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-gray-500">
                    Satisfaction Rate
                  </CardTitle>
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-size-stat">
                    {stats.satisfactionRate.toFixed(1)}%
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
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

              <Card className="border-gray-200/80 bg-white shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-gray-500">
                    Active Chats
                  </CardTitle>
                  <BarChart3 className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-size-stat">{stats.activeChats}</div>
                  <p className="mt-1 text-xs text-muted-foreground">Currently ongoing</p>
                </CardContent>
              </Card>
            </div>
          )}

          <div>
            <h2 className="mb-4 text-base font-semibold text-gray-900">Lead Management</h2>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <Card className="border-gray-200/80 bg-white shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-gray-500">
                    Total Leads
                  </CardTitle>
                  <UserCheck className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-size-stat">{leadStats.totalLeads}</div>
                  <p className="mt-1 text-xs text-muted-foreground">Captured by AI</p>
                </CardContent>
              </Card>

              <Card className="border-gray-200/80 bg-white shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-gray-500">
                    Converted
                  </CardTitle>
                  <Target className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-size-stat">{leadStats.convertedLeads}</div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {leadStats.totalLeads > 0
                      ? `${((leadStats.convertedLeads / leadStats.totalLeads) * 100).toFixed(1)}% conversion rate`
                      : "No leads yet"}
                  </p>
                </CardContent>
              </Card>

              <Card className="border-gray-200/80 bg-white shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-gray-500">
                    Est. Value
                  </CardTitle>
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-size-stat">
                    ${(leadStats.estimatedValue || 0).toLocaleString()}
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">Total estimated value</p>
                </CardContent>
              </Card>

              <Card className="border-gray-200/80 bg-white shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-gray-500">
                    AI Confidence
                  </CardTitle>
                  <Sparkles className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-size-stat">{leadStats.avgConfidence || 0}%</div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Average confidence score
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>

          <Card className="border-gray-200/80 bg-white shadow-sm">
            <CardHeader className="border-b border-gray-100 pb-4">
              <CardTitle className="text-base font-semibold text-gray-900">
                Peak Hours
              </CardTitle>
              <CardDescription>
                When your chatbot is used most frequently (hourly message distribution)
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="flex h-[300px] flex-col justify-end">
                <div className="flex h-full items-end justify-between gap-1">
                  {stats.peakHours.map((hour) => (
                    <div key={hour.hour} className="flex flex-1 flex-col items-center">
                      <div
                        className="w-full cursor-pointer rounded-t bg-primary transition-colors hover:bg-primary/80"
                        style={{
                          height: `${(hour.count / maxPeakCount) * 100}%`,
                          minHeight: hour.count > 0 ? "4px" : "0",
                        }}
                        title={`${hour.hour}:00 - ${hour.hour + 1}:00: ${hour.count} messages`}
                      />
                      <span className="mt-1 text-[10px] text-muted-foreground">
                        {hour.hour}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="mt-4 text-center text-sm text-muted-foreground">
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

          <div className="grid gap-3 md:grid-cols-2">
            <Card className="border-gray-200/80 bg-white shadow-sm">
              <CardHeader className="border-b border-gray-100 pb-4">
                <CardTitle className="text-base font-semibold text-gray-900">
                  Most Frequently Asked Questions
                </CardTitle>
                <CardDescription>Top 5 questions asked by users</CardDescription>
              </CardHeader>
              <CardContent className="pt-4">
                {loading ? (
                  <div className="py-8 text-center text-muted-foreground">Loading...</div>
                ) : stats.topQuestions.length > 0 ? (
                  <div className="divide-y divide-gray-100">
                    {stats.topQuestions.map((item, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between py-2.5"
                      >
                        <p className="flex-1 pr-4 text-sm">{item.question}</p>
                        <span className="text-xs font-medium text-primary">
                          {item.count}x
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-8 text-center text-muted-foreground">
                    Not enough data yet
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="border-gray-200/80 bg-white shadow-sm">
              <CardHeader className="border-b border-gray-100 pb-4">
                <CardTitle className="text-base font-semibold text-gray-900">
                  Chatbot Performance
                </CardTitle>
                <CardDescription>
                  Conversation resolution status distribution
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 pt-4">
                {loading ? (
                  <div className="py-8 text-center text-muted-foreground">Loading...</div>
                ) : (
                  <>
                    <div>
                      <div className="mb-2 flex items-center justify-between">
                        <span className="text-sm">Successfully Resolved</span>
                        <span className="text-sm font-medium">
                          {stats.performance.successful}%
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-muted">
                        <div
                          className="h-2 rounded-full bg-green-500 transition-all"
                          style={{ width: `${stats.performance.successful}%` }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="mb-2 flex items-center justify-between">
                        <span className="text-sm">Transferred to Live Support</span>
                        <span className="text-sm font-medium">
                          {stats.performance.transferred}%
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-muted">
                        <div
                          className="h-2 rounded-full bg-orange-500 transition-all"
                          style={{ width: `${stats.performance.transferred}%` }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="mb-2 flex items-center justify-between">
                        <span className="text-sm">Unresolved</span>
                        <span className="text-sm font-medium">
                          {stats.performance.unresolved}%
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-muted">
                        <div
                          className="h-2 rounded-full bg-red-500 transition-all"
                          style={{ width: `${stats.performance.unresolved}%` }}
                        />
                      </div>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </DashboardLayout>
    </PremiumProtection>
  );
}
