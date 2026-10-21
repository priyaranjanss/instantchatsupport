"use client";

import { alertDialog } from "@/components/ui/app-dialog";

import { useEffect, useState } from "react";
import DashboardLayout from "@/components/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PremiumProtection } from "@/components/route-protection";
import {
  BarChart3,
  TrendingUp,
  MessageCircle,
  Clock,
  UserCheck,
  DollarSign,
  Target,
  Sparkles,
  Download,
  Calendar,
  Activity,
  CheckCircle2,
  HelpCircle,
  ArrowUpRight,
  RefreshCw,
  Zap,
} from "lucide-react";

export default function AnalyticsPage() {
  const [timeRange, setTimeRange] = useState("30");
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
  }, [timeRange]);

  const fetchAnalytics = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`/api/analytics?days=${timeRange}`, {
        headers: { Authorization: `Bearer ${token}` },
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
        headers: { Authorization: `Bearer ${token}` },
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
    if (!seconds) return "0s";
    if (seconds < 60) return `${Math.round(seconds)}s`;
    if (seconds < 3600) return `${(seconds / 60).toFixed(1)}m`;
    return `${(seconds / 3600).toFixed(1)}h`;
  };

  const formatCurrency = (val?: number) => {
    if (!val) return "$0";
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(val);
  };

  const calculateChange = (current: number, previous: number): number => {
    if (previous === 0) return current > 0 ? 100 : 0;
    return ((current - previous) / previous) * 100;
  };

  const maxPeakCount =
    stats.peakHours.length > 0
      ? Math.max(...stats.peakHours.map((h) => h.count), 1)
      : 1;

  const peakHourData = stats.peakHours.length > 0
    ? stats.peakHours.reduce((max, h) => (h.count > max.count ? h : max), stats.peakHours[0])
    : null;

  return (
    <PremiumProtection>
      <DashboardLayout
        title="Analytics & Reports"
        description="Comprehensive insights into chatbot performance, customer engagement, and lead conversion"
      >
        <div className="space-y-4">
          {/* Action & Filter Toolbar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-border bg-card shadow-2xs">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-primary" /> Time Period:
              </span>
              <select
                value={timeRange}
                onChange={(e) => setTimeRange(e.target.value)}
                className="h-9 border border-border bg-background rounded-md px-3 py-1 text-xs font-semibold text-foreground focus:ring-1 focus:ring-primary focus:outline-none cursor-pointer"
              >
                <option value="7">Last 7 Days</option>
                <option value="30">Last 30 Days</option>
                <option value="90">Last 90 Days</option>
                <option value="365">Last 365 Days</option>
              </select>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => void alertDialog({ title: "Notice", description: "Exporting analytics report...", tone: "default" })}
              className="h-9 text-xs font-bold border-border hover:bg-muted"
            >
              <Download className="h-3.5 w-3.5 mr-1.5" />
              Export Report
            </Button>
          </div>

          {/* Section 1: Executive KPI Overview */}
          <div>
            <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <Activity className="h-3.5 w-3.5 text-primary" /> Chatbot Engagement KPIs
            </h3>

            {loading ? (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="h-28 animate-pulse rounded-xl border border-border bg-card" />
                ))}
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {/* Metric 1 */}
                <div className="group relative overflow-hidden rounded-xl border border-border bg-card p-4 transition-all duration-300 hover:shadow-md hover:border-primary/40">
                  <div className="flex items-center justify-between mb-2 relative z-10">
                    <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Total Messages</span>
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/15 text-blue-600 border border-blue-500/25 dark:bg-blue-500/25 dark:text-blue-400 dark:border-blue-500/35 shadow-2xs transition-transform duration-300 group-hover:scale-110">
                      <MessageCircle className="h-4.5 w-4.5" />
                    </div>
                  </div>
                  <div className="text-2xl font-extrabold tracking-tight text-foreground relative z-10">{stats.totalMessages.toLocaleString()}</div>
                  <div className="mt-2 text-xs text-muted-foreground pt-2 border-t border-border/60 flex items-center justify-between relative z-10">
                    <span>
                      {(() => {
                        const change = calculateChange(stats.totalMessages, stats.previousPeriod.totalMessages);
                        return change !== 0 ? (
                          <span className={change > 0 ? "font-bold text-emerald-600 dark:text-emerald-400" : "font-bold text-rose-500"}>
                            {change > 0 ? "+" : ""}{change.toFixed(1)}%
                          </span>
                        ) : (
                          <span>0% change</span>
                        );
                      })()}
                    </span>
                    <span className="text-[10px] text-muted-foreground">vs prev period</span>
                  </div>
                </div>

                {/* Metric 2 */}
                <div className="group relative overflow-hidden rounded-xl border border-border bg-card p-4 transition-all duration-300 hover:shadow-md hover:border-primary/40">
                  <div className="flex items-center justify-between mb-2 relative z-10">
                    <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Avg. Response Time</span>
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/15 text-violet-600 border border-violet-500/25 dark:bg-violet-500/25 dark:text-violet-400 dark:border-violet-500/35 shadow-2xs transition-transform duration-300 group-hover:scale-110">
                      <Clock className="h-4.5 w-4.5" />
                    </div>
                  </div>
                  <div className="text-2xl font-extrabold tracking-tight text-foreground relative z-10">{formatResponseTime(stats.avgResponseTime)}</div>
                  <div className="mt-2 text-xs text-muted-foreground pt-2 border-t border-border/60 flex items-center justify-between relative z-10">
                    <span>
                      {(() => {
                        const change = calculateChange(stats.avgResponseTime, stats.previousPeriod.avgResponseTime);
                        return change !== 0 ? (
                          <span className={change < 0 ? "font-bold text-emerald-600 dark:text-emerald-400" : "font-bold text-rose-500"}>
                            {change < 0 ? "-" : "+"}{Math.abs(change).toFixed(1)}%
                          </span>
                        ) : (
                          <span>Instant</span>
                        );
                      })()}
                    </span>
                    <span className="text-[10px] text-muted-foreground">AI speed score</span>
                  </div>
                </div>

                {/* Metric 3 */}
                <div className="group relative overflow-hidden rounded-xl border border-border bg-card p-4 transition-all duration-300 hover:shadow-md hover:border-primary/40">
                  <div className="flex items-center justify-between mb-2 relative z-10">
                    <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Satisfaction Rate</span>
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 border border-emerald-500/25 dark:bg-emerald-500/25 dark:text-emerald-400 dark:border-emerald-500/35 shadow-2xs transition-transform duration-300 group-hover:scale-110">
                      <TrendingUp className="h-4.5 w-4.5" />
                    </div>
                  </div>
                  <div className="text-2xl font-extrabold tracking-tight text-foreground relative z-10">{stats.satisfactionRate.toFixed(1)}%</div>
                  <div className="mt-2 text-xs text-muted-foreground pt-2 border-t border-border/60 flex items-center justify-between relative z-10">
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">+CSAT Score</span>
                    <span className="text-[10px] text-muted-foreground">Positive feedback</span>
                  </div>
                </div>

                {/* Metric 4 */}
                <div className="group relative overflow-hidden rounded-xl border border-border bg-card p-4 transition-all duration-300 hover:shadow-md hover:border-primary/40">
                  <div className="flex items-center justify-between mb-2 relative z-10">
                    <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Active Chats</span>
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 border border-amber-500/25 dark:bg-amber-500/25 dark:text-amber-400 dark:border-amber-500/35 shadow-2xs transition-transform duration-300 group-hover:scale-110">
                      <BarChart3 className="h-4.5 w-4.5" />
                    </div>
                  </div>
                  <div className="text-2xl font-extrabold tracking-tight text-foreground relative z-10">{stats.activeChats}</div>
                  <div className="mt-2 text-xs text-muted-foreground pt-2 border-t border-border/60 flex items-center justify-between relative z-10">
                    <span className="font-bold text-foreground">Live Sessions</span>
                    <span className="text-[10px] text-muted-foreground">Ongoing now</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Section 2: Lead & Pipeline Analytics */}
          <div>
            <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <Target className="h-3.5 w-3.5 text-primary" /> Lead & Pipeline Analytics
            </h3>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {/* Lead Metric 1 */}
              <div className="group relative overflow-hidden rounded-xl border border-border bg-card p-4 transition-all duration-300 hover:shadow-md hover:border-primary/40">
                <div className="flex items-center justify-between mb-2 relative z-10">
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Total Captured Leads</span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/15 text-blue-600 border border-blue-500/25 dark:bg-blue-500/25 dark:text-blue-400 dark:border-blue-500/35 shadow-2xs transition-transform duration-300 group-hover:scale-110">
                    <UserCheck className="h-4.5 w-4.5" />
                  </div>
                </div>
                <div className="text-2xl font-extrabold tracking-tight text-foreground relative z-10">{leadStats.totalLeads}</div>
                <p className="mt-2 text-xs text-muted-foreground pt-2 border-t border-border/60 relative z-10">Auto-captured from AI chats</p>
              </div>

              {/* Lead Metric 2 */}
              <div className="group relative overflow-hidden rounded-xl border border-border bg-card p-4 transition-all duration-300 hover:shadow-md hover:border-primary/40">
                <div className="flex items-center justify-between mb-2 relative z-10">
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Conversion Rate</span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-500/15 text-purple-600 border border-purple-500/25 dark:bg-purple-500/25 dark:text-purple-400 dark:border-purple-500/35 shadow-2xs transition-transform duration-300 group-hover:scale-110">
                    <Target className="h-4.5 w-4.5" />
                  </div>
                </div>
                <div className="text-2xl font-extrabold tracking-tight text-foreground relative z-10">
                  {leadStats.totalLeads > 0
                    ? `${((leadStats.convertedLeads / leadStats.totalLeads) * 100).toFixed(1)}%`
                    : "0%"}
                </div>
                <p className="mt-2 text-xs text-muted-foreground pt-2 border-t border-border/60 relative z-10">
                  {leadStats.convertedLeads} qualified deals
                </p>
              </div>

              {/* Lead Metric 3 */}
              <div className="group relative overflow-hidden rounded-xl border border-border bg-card p-4 transition-all duration-300 hover:shadow-md hover:border-primary/40">
                <div className="flex items-center justify-between mb-2 relative z-10">
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Est. Pipeline Value</span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 border border-emerald-500/25 dark:bg-emerald-500/25 dark:text-emerald-400 dark:border-emerald-500/35 shadow-2xs transition-transform duration-300 group-hover:scale-110">
                    <DollarSign className="h-4.5 w-4.5" />
                  </div>
                </div>
                <div className="text-2xl font-extrabold tracking-tight text-emerald-600 dark:text-emerald-400 relative z-10">
                  {formatCurrency(leadStats.estimatedValue)}
                </div>
                <p className="mt-2 text-xs text-muted-foreground pt-2 border-t border-border/60 relative z-10">Gross pipeline value</p>
              </div>

              {/* Lead Metric 4 */}
              <div className="group relative overflow-hidden rounded-xl border border-border bg-card p-4 transition-all duration-300 hover:shadow-md hover:border-primary/40">
                <div className="flex items-center justify-between mb-2 relative z-10">
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">AI Confidence</span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 border border-amber-500/25 dark:bg-amber-500/25 dark:text-amber-400 dark:border-amber-500/35 shadow-2xs transition-transform duration-300 group-hover:scale-110">
                    <Sparkles className="h-4.5 w-4.5" />
                  </div>
                </div>
                <div className="text-2xl font-extrabold tracking-tight text-amber-600 dark:text-amber-400 relative z-10">
                  {leadStats.avgConfidence || 0}%
                </div>
                <p className="mt-2 text-xs text-muted-foreground pt-2 border-t border-border/60 relative z-10">Average deal score</p>
              </div>
            </div>
          </div>

          {/* Section 3: Peak Hours Hourly Bar Chart */}
          <div className="rounded-xl border border-border bg-card overflow-hidden shadow-2xs">
            <div className="p-4 border-b border-border bg-muted/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                  <Clock className="h-4 w-4 text-primary" /> Hourly Peak Usage Distribution
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Hourly breakdown of message volume across all active chatbots
                </p>
              </div>

              {peakHourData && peakHourData.count > 0 && (
                <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 font-bold text-xs px-2.5 py-1 shrink-0">
                  Peak: {peakHourData.hour}:00 ({peakHourData.count} msgs)
                </Badge>
              )}
            </div>

            <div className="p-5">
              <div className="flex h-[240px] flex-col justify-end">
                <div className="flex h-full items-end justify-between gap-1.5 pt-4">
                  {stats.peakHours.map((hour) => {
                    const heightPercent = maxPeakCount > 0 ? (hour.count / maxPeakCount) * 100 : 0;
                    const isPeak = peakHourData?.hour === hour.hour && hour.count > 0;

                    return (
                      <div key={hour.hour} className="flex flex-1 flex-col items-center group relative">
                        {/* Tooltip */}
                        <div className="absolute -top-8 hidden group-hover:flex flex-col items-center z-10">
                          <span className="bg-foreground text-background text-[10px] font-bold px-2 py-0.5 rounded-md whitespace-nowrap shadow-md">
                            {hour.hour}:00 — {hour.count} msgs
                          </span>
                        </div>

                        {/* Bar */}
                        <div
                          className={`w-full rounded-t-md transition-all duration-300 ${
                            isPeak
                              ? "bg-primary shadow-xs"
                              : "bg-primary/30 hover:bg-primary/60"
                          }`}
                          style={{
                            height: `${heightPercent}%`,
                            minHeight: hour.count > 0 ? "6px" : "2px",
                          }}
                        />
                        <span className="mt-2 text-[10px] font-semibold text-muted-foreground">
                          {hour.hour}h
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Section 4: 2-Column Intelligence Grid */}
          <div className="grid gap-4 md:grid-cols-2">
            {/* Top FAQs Card */}
            <div className="rounded-xl border border-border bg-card overflow-hidden shadow-2xs flex flex-col">
              <div className="p-4 border-b border-border bg-muted/20">
                <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                  <HelpCircle className="h-4 w-4 text-primary" /> Most Frequently Asked Questions
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Top questions asked by visitors during chat sessions
                </p>
              </div>

              <div className="p-4 flex-1">
                {loading ? (
                  <div className="py-8 text-center text-xs text-muted-foreground">Loading FAQs...</div>
                ) : stats.topQuestions.length > 0 ? (
                  <div className="border border-border/80 rounded-xl bg-card divide-y divide-border/60 overflow-hidden text-xs">
                    {stats.topQuestions.map((item, i) => (
                      <div key={i} className="flex items-center justify-between p-3 hover:bg-muted/20 transition-colors gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="h-5 w-5 rounded-full bg-primary/10 text-primary font-extrabold text-[10px] flex items-center justify-center shrink-0">
                            #{i + 1}
                          </span>
                          <span className="font-semibold text-foreground truncate">{item.question}</span>
                        </div>
                        <Badge variant="outline" className="font-bold text-[10px] px-2 py-0.5 bg-muted shrink-0">
                          {item.count}x asked
                        </Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-12 text-center text-xs text-muted-foreground border border-dashed border-border rounded-xl">
                    No FAQs captured yet.
                  </div>
                )}
              </div>
            </div>

            {/* Chatbot Resolution Breakdown Card */}
            <div className="rounded-xl border border-border bg-card overflow-hidden shadow-2xs flex flex-col">
              <div className="p-4 border-b border-border bg-muted/20">
                <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Resolution & Transfer Rates
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Automated resolution vs human takeover distribution
                </p>
              </div>

              <div className="p-4 flex-1 space-y-4 justify-center flex flex-col">
                {loading ? (
                  <div className="py-8 text-center text-xs text-muted-foreground">Loading resolution stats...</div>
                ) : (
                  <>
                    {/* Item 1 */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-foreground flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-full bg-emerald-500" /> AI Successfully Resolved
                        </span>
                        <span className="text-emerald-600 dark:text-emerald-400">{stats.performance.successful}%</span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                          style={{ width: `${stats.performance.successful}%` }}
                        />
                      </div>
                    </div>

                    {/* Item 2 */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-foreground flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-full bg-amber-500" /> Transferred to Live Agent
                        </span>
                        <span className="text-amber-600 dark:text-amber-400">{stats.performance.transferred}%</span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full rounded-full bg-amber-500 transition-all duration-500"
                          style={{ width: `${stats.performance.transferred}%` }}
                        />
                      </div>
                    </div>

                    {/* Item 3 */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-foreground flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-full bg-rose-500" /> Unresolved Sessions
                        </span>
                        <span className="text-rose-600 dark:text-rose-400">{stats.performance.unresolved}%</span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full rounded-full bg-rose-500 transition-all duration-500"
                          style={{ width: `${stats.performance.unresolved}%` }}
                        />
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </DashboardLayout>
    </PremiumProtection>
  );
}
