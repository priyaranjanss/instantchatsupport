"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import DashboardLayout from "@/components/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Bot, MessageSquare, MessagesSquare, Sparkles, UserPlus } from "lucide-react";
import { EmptyState, LoadingRows, Panel, StatusBadge, formatNumber, toTitle } from "@/components/console/page";
import { PremiumProtection } from "@/components/route-protection";
import { cn } from "@/lib/utils";

interface LimitData {
  chatbot: {
    current: number;
    max: number;
    plan: string;
    canCreate: boolean;
    percentage: number;
  };
  conversation: {
    current: number;
    max: number;
    plan: string;
    canCreate: boolean;
    resetDate: string;
    percentage: number;
  };
  aiResponse: {
    current: number;
    max: number;
    plan: string;
    canSend: boolean;
    resetDate: string;
    percentage: number;
  };
  lead: {
    current: number;
    max: number;
    plan: string;
    canCreate: boolean;
    resetDate: string;
    percentage: number;
  };
  message: {
    current: number;
    max: number;
    percentage: number;
  };
  plan: {
    name: string;
    hasAccess: boolean;
    limits: any;
  };
}

export default function LimitsPage() {
  const [limits, setLimits] = useState<LimitData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLimits();
    // Live: the numbers move as chats happen, so re-read every 30 s while visible.
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") fetchLimits();
    }, 30_000);
    return () => clearInterval(timer);
  }, []);

  const fetchLimits = async () => {
    try {
      const response = await fetch("/api/limits");

      if (response.ok) {
        const data = await response.json();
        setLimits(data);
      }
    } catch (error) {
      console.error("Error fetching limits:", error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const rows = limits
    ? [
        { icon: Bot, label: "Chatbots", current: limits.chatbot.current, max: limits.chatbot.max, ok: limits.chatbot.canCreate, pct: limits.chatbot.percentage, reset: null as string | null, note: "Total" },
        { icon: MessagesSquare, label: "Conversations", current: limits.conversation.current, max: limits.conversation.max, ok: limits.conversation.canCreate, pct: limits.conversation.percentage, reset: limits.conversation.resetDate, note: "Per month" },
        { icon: Sparkles, label: "AI replies", current: limits.aiResponse.current, max: limits.aiResponse.max, ok: limits.aiResponse.canSend, pct: limits.aiResponse.percentage, reset: limits.aiResponse.resetDate, note: "Per month" },
        { icon: UserPlus, label: "Leads", current: limits.lead.current, max: limits.lead.max, ok: limits.lead.canCreate, pct: limits.lead.percentage, reset: limits.lead.resetDate, note: "Per month" },
        { icon: MessageSquare, label: "Messages per conversation", current: limits.message.current, max: limits.message.max, ok: true, pct: 0, reset: null as string | null, note: "Per conversation" },
      ]
    : [];

  return (
    <PremiumProtection>
      <DashboardLayout
        title="Usage"
        description="How much of your plan you have used this period."
        actions={
          <Button asChild variant={limits?.plan.hasAccess ? "outline" : "default"}>
            <Link href="/dashboard/settings">{limits?.plan.hasAccess ? "Manage plan" : "Choose a plan"}</Link>
          </Button>
        }
      >
        {loading ? (
          <Panel flush>
            <LoadingRows rows={5} />
          </Panel>
        ) : !limits ? (
          <Panel>
            <EmptyState title="Usage is unavailable" description="Refresh the page or try again in a moment." />
          </Panel>
        ) : (
          <>
            <div className="flex flex-col gap-1 console-panel px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <p className="text-base font-semibold">{toTitle(limits.plan.name || "Free")} plan</p>
                <StatusBadge status={limits.plan.hasAccess ? "ACTIVE" : "INACTIVE"} label={limits.plan.hasAccess ? "Active" : "No access"} />
              </div>
              <p className="text-sm text-muted-foreground">Monthly quotas reset automatically on the dates below.</p>
            </div>

            <div className="console-panel px-4 py-3.5 text-sm">
              <p className="font-medium">What counts, and what happens at a limit</p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
                <li>AI is included in your plan. Nothing is charged per reply, per action or per resolution.</li>
                <li>Free: the welcome message, replies to a plain greeting or thanks, handoff notices and error notices.</li>
                <li>A chat only counts once the visitor writes in it. Chats opened and left empty are free.</li>
                <li>
                  At any limit your chatbot never goes silent. It takes the visitor&apos;s details and hands the chat
                  to your inbox, and you get a notification and an email. You are also told at 80%.
                </li>
              </ul>
            </div>

            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
              {rows.map((row) => {
                const unlimited = row.max === -1;
                const perConversation = row.label === "Messages per conversation";
                const near = !unlimited && row.ok && row.pct >= 90;
                const Icon = row.icon;
                return (
                  <li key={row.label} className="console-panel flex flex-col p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{row.label}</p>
                        <p className="text-xs text-muted-foreground">{row.note}</p>
                      </div>
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
                        <Icon className="h-4 w-4" />
                      </span>
                    </div>
                    <p className="mt-4 text-2xl font-semibold tabular-nums tracking-tight">
                      {perConversation ? formatNumber(row.max) : formatNumber(row.current)}
                      {!perConversation ? (
                        <span className="text-sm font-normal text-muted-foreground">
                          {" "}
                          / {unlimited ? "Unlimited" : formatNumber(row.max)}
                        </span>
                      ) : (
                        <span className="text-sm font-normal text-muted-foreground"> max</span>
                      )}
                    </p>
                    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
                      {!unlimited && !perConversation ? (
                        <div
                          className={cn("h-full rounded-full", !row.ok ? "bg-red-500" : near ? "bg-amber-500" : "bg-blue-600")}
                          style={{ width: `${Math.min(100, row.pct)}%` }}
                        />
                      ) : null}
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                      <span className={cn(!row.ok && "font-medium text-red-700", near && "font-medium text-amber-800")}>
                        {!row.ok
                          ? "Limit reached"
                          : unlimited || perConversation
                            ? "No monthly cap"
                            : `${row.pct}% used`}
                      </span>
                      <span>{row.reset ? `Resets ${formatDate(row.reset)}` : ""}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </DashboardLayout>
    </PremiumProtection>
  );
}
