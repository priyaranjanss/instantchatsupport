"use client";

import { useEffect, useRef, useState } from "react";
import { Activity, MessageSquare, Smile, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import DashboardLayout from "@/components/dashboard-layout";
import { PremiumProtection } from "@/components/route-protection";
import {
  DetailList,
  DistributionBar,
  EmptyState,
  Panel,
  Segmented,
  StatStrip,
  formatNumber,
} from "@/components/console/page";
import { cn } from "@/lib/utils";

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
    performanceCounts: { total: 0, successful: 0, transferred: 0, unresolved: 0 },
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
    statusBreakdown: {} as Record<string, number>,
  });
  const [loading, setLoading] = useState(true);
  const analyticsRequest = useRef(0);

  useEffect(() => {
    fetchAnalytics();
    fetchLeadStats();
  }, [timeRange]);

  const fetchAnalytics = async () => {
    const requestId = ++analyticsRequest.current;
    setLoading(true);
    try {
      const res = await fetch(`/api/analytics?days=${timeRange}&tz=${encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone)}`, { cache: "no-store" });
      if (requestId !== analyticsRequest.current) return;
      if (res.ok) setStats(await res.json());
    } catch (error) {
      console.error("Analytics fetch error:", error);
    } finally {
      if (requestId === analyticsRequest.current) setLoading(false);
    }
  };

  const fetchLeadStats = async () => {
    try {
      const response = await fetch("/api/leads/stats");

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

  const Delta = ({ current, previous, invert = false }: { current: number; previous: number; invert?: boolean }) => {
    const change = calculateChange(current, previous);
    if (!previous && !current) return <span>No activity in the previous period</span>;
    const good = invert ? change <= 0 : change >= 0;
    return (
      <span className={good ? "text-emerald-700" : "text-red-700"}>
        {change >= 0 ? "+" : ""}
        {change.toFixed(0)}% vs previous period
      </span>
    );
  };

  const outcomes = [
    { key: "resolved", label: "Resolved by AI", value: stats.performanceCounts.successful, tone: "emerald" as const },
    { key: "handoff", label: "Handed to an agent", value: stats.performanceCounts.transferred, tone: "amber" as const },
    { key: "unresolved", label: "Unresolved", value: stats.performanceCounts.unresolved, tone: "red" as const },
  ];
  const outcomeTotal = stats.performanceCounts.total;
  const STAGES = [
    { key: "NEW", label: "New" },
    { key: "CONTACTED", label: "Contacted" },
    { key: "QUALIFIED", label: "Qualified" },
    { key: "NEGOTIATING", label: "Negotiating" },
    { key: "WON", label: "Won" },
    { key: "LOST", label: "Lost" },
  ];
  const byStatus = leadStats.statusBreakdown || {};
  const leadStages = STAGES.map((stage) => ({ ...stage, value: byStatus[stage.key] || 0 }));
  const hasLeads = leadStages.some((stage) => stage.value > 0);
  const maxQuestion = Math.max(1, ...stats.topQuestions.map((item) => item.count));
  const hours = Array.from({ length: 24 }, (_, hour) => stats.peakHours.find((h) => h.hour === hour)?.count ?? 0);

  const downloadReport = (path: string, format: "csv" | "pdf") => {
    window.location.assign(`${path}?days=${timeRange}&format=${format}`);
  };

  return (
    <PremiumProtection>
      <DashboardLayout
        title="Analytics"
        description="How your chatbots are performing and what visitors ask about."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => downloadReport("/api/analytics/export", "csv")}>Usage CSV</Button>
            <Button variant="outline" size="sm" onClick={() => downloadReport("/api/analytics/export", "pdf")}>Usage PDF</Button>
            <Button variant="outline" size="sm" onClick={() => downloadReport("/api/conversations/export", "csv")}>Conversations CSV</Button>
            <Button variant="outline" size="sm" onClick={() => downloadReport("/api/conversations/export", "pdf")}>Conversations PDF</Button>
          <Segmented
            label="Period"
            value={timeRange}
            onChange={setTimeRange}
            options={[
              { value: "7", label: "7 days" },
              { value: "30", label: "30 days" },
              { value: "90", label: "90 days" },
              { value: "365", label: "1 year" },
            ]}
          />
          </div>
        }
      >
        <StatStrip
          loading={loading}
          items={[
            {
              label: "Messages",
              value: formatNumber(stats.totalMessages),
              hint: <Delta current={stats.totalMessages} previous={stats.previousPeriod.totalMessages} />,
              icon: MessageSquare,
            },
            {
              label: "Avg. response time",
              value: formatResponseTime(stats.avgResponseTime),
              hint: <Delta current={stats.avgResponseTime} previous={stats.previousPeriod.avgResponseTime} invert />,
              icon: Timer,
            },
            {
              label: "Satisfaction",
              value: `${Math.round(stats.satisfactionRate)}%`,
              hint: <Delta current={stats.satisfactionRate} previous={stats.previousPeriod.satisfactionRate} />,
              icon: Smile,
            },
            {
              label: "Active chats",
              value: formatNumber(stats.activeChats),
              hint: "Open right now",
              icon: Activity,
            },
          ]}
        />

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <Panel
            title="Activity by hour"
            description={peakHourData ? `Busiest at ${String(peakHourData.hour).padStart(2, "0")}:00` : "No activity yet"}
          >
            <div className="flex h-40 items-end gap-1" role="img" aria-label="Messages by hour of day">
              {hours.map((count, hour) => (
                <div key={hour} className="group relative flex h-full flex-1 items-end">
                  <div
                    className={cn(
                      "w-full rounded-t",
                      !count
                        ? "bg-muted"
                        : hour === peakHourData?.hour
                          ? "bg-blue-700"
                          : "bg-blue-500/80 group-hover:bg-blue-600"
                    )}
                    style={{ height: `${Math.max(3, (count / maxPeakCount) * 100)}%` }}
                  />
                  <span className="pointer-events-none absolute -top-6 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded bg-navy px-1.5 py-0.5 text-xs text-white group-hover:block">
                    {String(hour).padStart(2, "0")}:00 · {count}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-2 flex justify-between text-xs text-muted-foreground">
              <span>00:00</span>
              <span>06:00</span>
              <span>12:00</span>
              <span>18:00</span>
              <span>23:00</span>
            </div>
          </Panel>

          <Panel title="Conversation outcomes" description={`${formatNumber(outcomeTotal)} conversations`}>
            <DistributionBar items={outcomes} columns={1} />

          </Panel>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Panel title="Top questions" flush>
            {stats.topQuestions.length === 0 ? (
              <EmptyState title="No questions yet" description="Frequent visitor questions will appear here." />
            ) : (
              <ol className="divide-y divide-border">
                {stats.topQuestions.slice(0, 8).map((item, index) => (
                  <li key={index} className="px-4 py-2.5 text-sm">
                    <div className="flex items-center gap-3">
                      <span
                        className={cn(
                          "grid h-5 w-5 shrink-0 place-items-center rounded text-[11px] font-semibold tabular-nums",
                          "bg-muted text-muted-foreground"
                        )}
                      >
                        {index + 1}
                      </span>
                      <span className="min-w-0 flex-1 truncate">{item.question}</span>
                      <span className="shrink-0 font-medium tabular-nums">{formatNumber(item.count)}</span>
                    </div>
                    <div className="ml-8 mt-1.5 h-1 overflow-hidden rounded-full bg-muted">
                      <div className="h-full rounded-full bg-blue-500" style={{ width: `${(item.count / maxQuestion) * 100}%` }} />
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </Panel>

          <Panel
            title="Lead pipeline"
            description={`${formatNumber(leadStats.totalLeads)} leads · ${formatCurrency(leadStats.estimatedValue)} estimated value`}
          >
            {!hasLeads ? (
              <p className="text-sm text-muted-foreground">No leads captured yet.</p>
            ) : (
              <DistributionBar items={leadStages} />
            )}
            <div className="mt-4 border-t border-border pt-3">
            <DetailList
              items={[
                { label: "Converted", value: formatNumber(leadStats.convertedLeads) },
                { label: "Average AI confidence", value: `${leadStats.avgConfidence || 0}%` },
              ]}
            />
            </div>
          </Panel>
        </div>
      </DashboardLayout>
    </PremiumProtection>
  );
}
