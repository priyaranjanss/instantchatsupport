"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, CalendarPlus, CheckCircle2, MessagesSquare, UserPlus } from "lucide-react";
import DashboardLayout from "@/components/dashboard-layout";
import { Button } from "@/components/ui/button";
import { PremiumProtection } from "@/components/route-protection";
import { fetchSession } from "@/lib/client-auth";
import {
  Avatar,
  DetailList,
  DistributionBar,
  EmptyState,
  LoadingRows,
  Panel,
  StatStrip,
  StatusBadge,
  formatNumber,
  formatRelative,
} from "@/components/console/page";
import { formatLeadValue } from "@/components/leads/lead-kpi-cards";
import { cn } from "@/lib/utils";

type Conversation = {
  id: string;
  visitorName?: string | null;
  visitorEmail?: string | null;
  isResolved?: boolean;
  status?: string;
  createdAt: string;
  updatedAt: string;
  chatbot?: { id: string; name: string } | null;
  messages?: Array<{ content?: string }>;
  _count?: { messages?: number };
};

type Chatbot = {
  id: string;
  name: string;
  isActive?: boolean;
  websiteUrl?: string | null;
  _count?: { conversations?: number };
};

type LeadStats = {
  totalLeads?: number;
  totalValue?: number;
  conversionRate?: string | number;
  statusBreakdown?: Record<string, number>;
};

type Analytics = {
  totalMessages?: number;
  avgResponseTime?: number;
  satisfactionRate?: number;
  topQuestions?: Array<{ question: string; count: number }>;
  performanceCounts?: { total: number; successful: number; transferred: number; unresolved: number };
  performance?: { successful: number; transferred: number; unresolved: number };
};

const DAY = 24 * 60 * 60 * 1000;
const TREND_DAYS = 14;

const STAGES = [
  { key: "NEW", label: "New" },
  { key: "CONTACTED", label: "Contacted" },
  { key: "QUALIFIED", label: "Qualified" },
  { key: "NEGOTIATING", label: "Negotiating" },
  { key: "WON", label: "Won" },
  { key: "LOST", label: "Lost" },
];

const formatResponseTime = (seconds?: number) => {
  if (!seconds) return "—";
  if (seconds < 60) return `${Math.round(seconds)}s`;
  if (seconds < 3600) return `${(seconds / 60).toFixed(1)}m`;
  return `${(seconds / 3600).toFixed(1)}h`;
};

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

export default function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [firstName, setFirstName] = useState("");
  const [chatbots, setChatbots] = useState<Chatbot[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [homeSummary, setHomeSummary] = useState<{ open: number; total: number; week: number; resolved: number } | null>(null);
  const [trendStarts, setTrendStarts] = useState<string[]>([]);
  const [leadStats, setLeadStats] = useState<LeadStats | null>(null);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchSession().then((session) => {
      if (cancelled || !session) return;
      const name = (session as { name?: string | null }).name || session.email?.split("@")[0] || "";
      setFirstName(name.split(" ")[0]);
    });

    const json = (res: Response) => (res.ok ? res.json().catch(() => null) : null);

    (async () => {
      try {
        const [bots, convs, stats, insight] = await Promise.all([
          fetch("/api/chatbots").then(json),
          fetch("/api/conversations?view=home").then(json),
          fetch("/api/leads/stats").then(json),
          fetch("/api/analytics?days=30").then(json),
        ]);
        if (cancelled) return;
        setChatbots(Array.isArray(bots) ? bots : []);
        if (convs?.recent) {
          setConversations(convs.recent);
          setHomeSummary({ open: convs.open, total: convs.total, week: convs.week, resolved: convs.resolved });
          setTrendStarts(Array.isArray(convs.trend) ? convs.trend.map((row: { createdAt: string }) => row.createdAt) : []);
        } else {
          const list: Conversation[] = Array.isArray(convs) ? convs : convs?.conversations ?? [];
          setConversations([...list].sort((a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt)));
        }
        setLeadStats(stats);
        setAnalytics(insight);
      } catch (error) {
        console.error("Overview fetch error:", error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const metrics = useMemo(() => {
    if (homeSummary) {
      const resolvedRate = homeSummary.total ? Math.round((homeSummary.resolved / homeSummary.total) * 100) : 0;
      return { open: homeSummary.open, thisWeek: homeSummary.week, resolvedRate, total: homeSummary.total };
    }
    const open = conversations.filter((c) => c.status === "OPEN" || c.status === "IN_PROGRESS" || c.status === "WAITING_FOR_HUMAN").length;
    const resolved = conversations.filter((c) => c.status === "RESOLVED" || c.status === "CLOSED").length;
    const weekAgo = Date.now() - 7 * DAY;
    const thisWeek = conversations.filter((c) => +new Date(c.createdAt) >= weekAgo).length;
    const resolvedRate = conversations.length ? Math.round((resolved / conversations.length) * 100) : 0;
    return { open, thisWeek, resolvedRate, total: conversations.length };
  }, [conversations, homeSummary]);

  // Conversations started per day over the last two weeks.
  const trend = useMemo(() => {
    const today = startOfDay(new Date());
    const days = Array.from({ length: TREND_DAYS }, (_, index) => {
      const time = today - (TREND_DAYS - 1 - index) * DAY;
      return { time, count: 0 };
    });
    const stamps = trendStarts.length ? trendStarts : conversations.map((conversation) => conversation.createdAt);
    for (const stamp of stamps) {
      const day = startOfDay(new Date(stamp));
      const slot = days.find((item) => item.time === day);
      if (slot) slot.count += 1;
    }
    return days;
  }, [conversations, trendStarts]);
  const trendMax = Math.max(1, ...trend.map((day) => day.count));
  const trendTotal = trend.reduce((sum, day) => sum + day.count, 0);

  const leadCount = leadStats?.totalLeads ?? 0;
  const stageItems = STAGES.map((stage) => ({ ...stage, value: leadStats?.statusBreakdown?.[stage.key] || 0 }));
  const performance = analytics?.performanceCounts;
  const outcomeTotal = performance?.total ?? 0;
  const topQuestions = (analytics?.topQuestions || []).slice(0, 5);
  const maxConversations = Math.max(1, ...chatbots.map((bot) => bot._count?.conversations || 0));

  return (
    <PremiumProtection>
      <DashboardLayout
        title="Dashboard"
        description="Activity across your whole workspace."
        intro={
          <div>
            <h2 className="text-xl font-semibold tracking-tight">{firstName ? `Good to see you, ${firstName}` : "Welcome back"}</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">Here&apos;s what&apos;s happening across your chatbots today.</p>
          </div>
        }
        actions={
          <>
            <Button asChild variant="outline">
              <Link href="/dashboard/conversations">Open inbox</Link>
            </Button>
            <Button asChild>
              <Link href="/dashboard/chatbots">New chatbot</Link>
            </Button>
          </>
        }
      >
        <StatStrip
          loading={loading}
          items={[
            {
              label: "Open conversations",
              value: formatNumber(metrics.open),
              hint: "Waiting on your team or the AI",
              href: "/dashboard/conversations",
              icon: MessagesSquare,
            },
            {
              label: "New this week",
              value: formatNumber(metrics.thisWeek),
              hint: `${formatNumber(metrics.total)} conversations in total`,
              icon: CalendarPlus,
            },
            {
              label: "Resolution rate",
              value: `${metrics.resolvedRate}%`,
              hint: `${formatNumber(analytics?.totalMessages ?? 0)} messages in the last 30 days`,
              icon: CheckCircle2,
            },
            {
              label: "Leads captured",
              value: formatNumber(leadCount),
              hint: "From all chatbots",
              href: "/dashboard/leads",
              icon: UserPlus,
            },
          ]}
        />

        {/* Lead pipeline, full width */}
        <Panel
          title="Lead pipeline"
          description={
            leadCount
              ? `${formatNumber(leadCount)} leads · ${formatLeadValue(leadStats?.totalValue)} pipeline value · ${leadStats?.conversionRate ?? 0}% win rate`
              : "Leads your chatbots capture, grouped by stage"
          }
          actions={
            <Button asChild variant="ghost" size="sm">
              <Link href="/dashboard/leads">Open leads</Link>
            </Button>
          }
        >
          {loading ? (
            <div className="h-14 animate-pulse rounded-md bg-muted" />
          ) : leadCount === 0 ? (
            <p className="text-sm text-muted-foreground">No leads yet. They appear here as soon as a chatbot captures one.</p>
          ) : (
            <DistributionBar items={stageItems} columns={6} />
          )}
        </Panel>

        {/* Activity */}
        <div className="grid gap-4 lg:grid-cols-3">
          <Panel
            className="lg:col-span-2"
            title="Conversations"
            description={`${formatNumber(trendTotal)} started in the last ${TREND_DAYS} days`}
          >
            {loading ? (
              <div className="h-36 animate-pulse rounded-md bg-muted" />
            ) : (
              <>
                <div className="flex h-36 items-end gap-1.5" role="img" aria-label={`Conversations per day, last ${TREND_DAYS} days`}>
                  {trend.map((day, index) => {
                    const label = new Date(day.time).toLocaleDateString(undefined, { day: "numeric", month: "short" });
                    const isToday = index === trend.length - 1;
                    return (
                      <div key={day.time} className="group relative flex h-full flex-1 items-end">
                        <div
                          className={cn(
                            "w-full rounded-t",
                            !day.count ? "bg-muted" : isToday ? "bg-blue-700" : "bg-blue-500/80 group-hover:bg-blue-600"
                          )}
                          style={{ height: `${Math.max(4, (day.count / trendMax) * 100)}%` }}
                        />
                        <span className="pointer-events-none absolute -top-7 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded bg-navy px-1.5 py-0.5 text-xs text-white group-hover:block">
                          {label} · {day.count}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-2 flex justify-between text-xs text-muted-foreground">
                  <span>
                    {new Date(trend[0].time).toLocaleDateString(undefined, { day: "numeric", month: "short" })}
                  </span>
                  <span>Today</span>
                </div>
              </>
            )}
          </Panel>

          <Panel title="Last 30 days" description="How conversations ended">
            {loading ? (
              <div className="h-36 animate-pulse rounded-md bg-muted" />
            ) : (
              <>
                {outcomeTotal ? (
                  <DistributionBar
                    columns={1}
                    items={[
                      { key: "resolved", label: "Resolved by AI", value: performance!.successful, tone: "emerald" },
                      { key: "handoff", label: "Handed to your team", value: performance!.transferred, tone: "amber" },
                      { key: "unresolved", label: "Unresolved", value: performance!.unresolved, tone: "red" },
                    ]}
                  />
                ) : (
                  <p className="text-sm text-muted-foreground">Outcomes appear once visitors start chatting.</p>
                )}
                <div className="mt-4 border-t border-border pt-3">
                  <DetailList
                    items={[
                      { label: "Average response time", value: formatResponseTime(analytics?.avgResponseTime) },
                      {
                        label: "Satisfaction",
                        value: analytics?.satisfactionRate ? `${Math.round(analytics.satisfactionRate)}%` : "—",
                      },
                    ]}
                  />
                </div>
              </>
            )}
          </Panel>
        </div>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
          <Panel
            title="Recent conversations"
            description={metrics.total ? `Latest ${Math.min(5, conversations.length)} of ${formatNumber(metrics.total)}` : undefined}
            footer={
              conversations.length > 0 ? (
                <Link
                  href="/dashboard/conversations"
                  className="flex items-center justify-center gap-1.5 text-sm font-medium text-blue-700 hover:underline"
                >
                  View all conversations
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : undefined
            }
            flush
          >
            {loading ? (
              <LoadingRows rows={5} />
            ) : conversations.length === 0 ? (
              <EmptyState
                title="No conversations yet"
                description="Install your chatbot on a website and visitor chats will appear here."
                action={
                  <Button asChild variant="outline">
                    <Link href="/dashboard/integrations">Install the widget</Link>
                  </Button>
                }
              />
            ) : (
              <ul className="divide-y divide-border">
                {conversations.slice(0, 5).map((conversation) => {
                  const name = conversation.visitorName || conversation.visitorEmail || "Anonymous visitor";
                  return (
                    <li key={conversation.id}>
                      <Link
                        href={`/dashboard/conversations?id=${conversation.id}`}
                        className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/40"
                      >
                        <Avatar name={name} />
                        <div className="min-w-0 flex-1">
                          <div className="flex min-w-0 items-center gap-2">
                            <p className="truncate text-sm font-medium">{name}</p>
                            {conversation.chatbot?.name ? (
                              <span className="hidden shrink-0 text-xs text-muted-foreground md:inline">
                                · {conversation.chatbot.name}
                              </span>
                            ) : null}
                          </div>
                          <p className="truncate text-sm text-muted-foreground">
                            {conversation.messages?.[0]?.content || "No messages yet"}
                          </p>
                        </div>
                        <div className="hidden shrink-0 text-right sm:block">
                          <StatusBadge status={conversation.status || "OPEN"} />
                          <p className="mt-1 text-xs text-muted-foreground">{formatRelative(conversation.updatedAt)}</p>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>

          <div className="space-y-4">
            <Panel title="Top questions" description="Most asked in the last 30 days" flush>
              {loading ? (
                <LoadingRows rows={3} />
              ) : topQuestions.length === 0 ? (
                <p className="px-4 pb-4 text-sm text-muted-foreground">Frequent visitor questions will appear here.</p>
              ) : (
                <ol className="divide-y divide-border">
                  {topQuestions.map((item, index) => (
                    <li key={index} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                      <span className="grid h-5 w-5 shrink-0 place-items-center rounded bg-muted text-[11px] font-semibold tabular-nums text-muted-foreground">
                        {index + 1}
                      </span>
                      <span className="min-w-0 flex-1 truncate">{item.question}</span>
                      <span className="shrink-0 tabular-nums text-muted-foreground">{formatNumber(item.count)}</span>
                    </li>
                  ))}
                </ol>
              )}
            </Panel>

            <Panel
              title="Chatbots"
              actions={
                <Button asChild variant="ghost" size="sm">
                  <Link href="/dashboard/chatbots">Manage</Link>
                </Button>
              }
              flush
            >
              {!loading && chatbots.length === 0 ? (
                <EmptyState title="No chatbots yet" description="Create one to start answering visitors." />
              ) : (
                <ul className="divide-y divide-border">
                  {chatbots.slice(0, 5).map((bot) => {
                    const count = bot._count?.conversations || 0;
                    return (
                      <li key={bot.id}>
                        <Link href={`/dashboard/chatbots/${bot.id}`} className="block px-4 py-3 hover:bg-muted/40">
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-sm font-medium">{bot.name}</p>
                            <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                              {formatNumber(count)} chats
                            </span>
                          </div>
                          <div className="mt-2 h-1 overflow-hidden rounded-full bg-muted">
                            <div className="h-full rounded-full bg-primary" style={{ width: `${(count / maxConversations) * 100}%` }} />
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Panel>
          </div>
        </div>
      </DashboardLayout>
    </PremiumProtection>
  );
}
