"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import DashboardLayout from "@/components/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PremiumProtection } from "@/components/route-protection";
import {
  Bot,
  MessageCircle,
  Brain,
  BarChart3,
  UserCheck,
  Zap,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  Calendar,
} from "lucide-react";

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
  }, []);

  const fetchLimits = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;

      const response = await fetch("/api/limits", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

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

  const limitCards = limits
    ? [
        {
          title: "TOTAL CHATBOTS",
          icon: Bot,
          current: limits.chatbot.current,
          max: limits.chatbot.max,
          canUse: limits.chatbot.canCreate,
          percentage: limits.chatbot.percentage,
          glow: "from-blue-500/25 to-indigo-500/15",
          iconBg: "bg-blue-500/15 text-blue-600 border border-blue-500/25 dark:bg-blue-500/25 dark:text-blue-400 dark:border-blue-500/35",
        },
        {
          title: "CONVERSATIONS",
          icon: MessageCircle,
          current: limits.conversation.current,
          max: limits.conversation.max,
          canUse: limits.conversation.canCreate,
          percentage: limits.conversation.percentage,
          resetDate: limits.conversation.resetDate,
          glow: "from-violet-500/25 to-purple-500/15",
          iconBg: "bg-violet-500/15 text-violet-600 border border-violet-500/25 dark:bg-violet-500/25 dark:text-violet-400 dark:border-violet-500/35",
        },
        {
          title: "AI RESPONSES",
          icon: Brain,
          current: limits.aiResponse.current,
          max: limits.aiResponse.max,
          canUse: limits.aiResponse.canSend,
          percentage: limits.aiResponse.percentage,
          resetDate: limits.aiResponse.resetDate,
          glow: "from-emerald-500/25 to-teal-500/15",
          iconBg: "bg-emerald-500/15 text-emerald-600 border border-emerald-500/25 dark:bg-emerald-500/25 dark:text-emerald-400 dark:border-emerald-500/35",
        },
        {
          title: "TOTAL LEADS",
          icon: UserCheck,
          current: limits.lead.current,
          max: limits.lead.max,
          canUse: limits.lead.canCreate,
          percentage: limits.lead.percentage,
          resetDate: limits.lead.resetDate,
          glow: "from-amber-500/25 to-orange-500/15",
          iconBg: "bg-amber-500/15 text-amber-600 border border-amber-500/25 dark:bg-amber-500/25 dark:text-amber-400 dark:border-amber-500/35",
        },
        {
          title: "LOGGED MESSAGES",
          icon: BarChart3,
          current: limits.message.current,
          max: limits.message.max,
          canUse: true,
          percentage: 0,
          glow: "from-cyan-500/25 to-blue-500/15",
          iconBg: "bg-cyan-500/15 text-cyan-600 border border-cyan-500/25 dark:bg-cyan-500/25 dark:text-cyan-400 dark:border-cyan-500/35",
          note: "Message quotas are evaluated per conversation context window",
        },
      ]
    : [];

  return (
    <PremiumProtection>
      <DashboardLayout
        title="Usage & Limits"
        description="Monitor real-time workspace resource consumption and plan quotas"
      >
        <div className="space-y-4">
          {loading ? (
            <div className="space-y-4">
              <div className="h-16 animate-pulse rounded-xl border border-border bg-card" />
              <div className="grid gap-4 grid-cols-1 md:grid-cols-2">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="h-32 animate-pulse rounded-xl border border-border bg-card" />
                ))}
              </div>
            </div>
          ) : limits ? (
            <>
              {/* Minimal Header Plan Banner */}
              <div className="p-3.5 rounded-xl border border-border bg-card shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-8 w-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20">
                    <Zap className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Current Plan</span>
                      <Badge
                        variant="outline"
                        className={`text-[10px] font-bold px-1.5 py-0 ${
                          limits.plan.hasAccess
                            ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/30"
                            : "bg-amber-500/10 text-amber-600 border-amber-500/30"
                        }`}
                      >
                        {limits.plan.hasAccess ? "ACTIVE" : "NO ACTIVE ACCESS"}
                      </Badge>
                    </div>
                    <h2 className="text-sm font-bold text-foreground uppercase tracking-wide truncate">
                      {limits.plan.name || "Standard Plan"}
                    </h2>
                  </div>
                </div>

                <Button asChild variant="outline" size="sm" className="h-8 px-3 text-xs font-semibold border-border hover:bg-muted shrink-0 gap-1.5">
                  <Link href="/dashboard/pricing">
                    View Other Plans <ArrowUpRight className="h-3.5 w-3.5 text-primary" />
                  </Link>
                </Button>
              </div>

              {/* Minimal Cards Grid (Exact matching alignment with reference image) */}
              <div className="grid gap-4 grid-cols-1 md:grid-cols-2">
                {limitCards.map((item) => {
                  const Icon = item.icon;
                  const isUnlimited = item.max === -1;
                  const isNearLimit = !isUnlimited && item.canUse && item.percentage >= 90;
                  const isExceeded = !item.canUse;

                  return (
                    <div
                      key={item.title}
                      className="group relative overflow-hidden rounded-xl border border-border/80 bg-card p-4 shadow-2xs flex flex-col justify-between space-y-3.5 hover:border-border transition-colors"
                    >
                      {/* Upper Section (Left: Title + Count; Right: Icon + Badge) */}
                      <div className="flex items-start justify-between gap-2 relative z-10">
                        {/* Left Column */}
                        <div className="space-y-2 min-w-0">
                          <span className="text-[11px] font-bold text-muted-foreground tracking-wider uppercase block truncate">
                            {item.title}
                          </span>
                          <div className="flex items-baseline gap-1 flex-wrap">
                            <span className="text-2xl font-extrabold text-foreground tracking-tight">
                              {item.current.toLocaleString()}
                            </span>
                            <span className="text-xs font-semibold text-muted-foreground truncate">
                              / {isUnlimited ? "Unlimited" : item.max.toLocaleString()}
                            </span>
                          </div>
                        </div>

                        {/* Right Column */}
                        <div className="flex flex-col items-end gap-3 shrink-0">
                          <div className={`h-9 w-9 rounded-xl flex items-center justify-center ${item.iconBg} shadow-2xs transition-transform duration-300 group-hover:scale-110`}>
                            <Icon className="h-4.5 w-4.5" />
                          </div>

                          <Badge
                            variant="outline"
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-full flex items-center gap-1 ${
                              isExceeded
                                ? "bg-rose-500/10 text-rose-600 border-rose-500/30"
                                : isNearLimit
                                ? "bg-amber-500/10 text-amber-600 border-amber-500/30"
                                : "bg-emerald-500/10 text-emerald-600 border-emerald-500/30"
                            }`}
                          >
                            {isExceeded ? (
                              <>
                                <AlertCircle className="h-3 w-3" /> Exceeded
                              </>
                            ) : isNearLimit ? (
                              <>
                                <AlertTriangle className="h-3 w-3" /> {item.percentage}% Used
                              </>
                            ) : (
                              <>
                                <CheckCircle2 className="h-3 w-3" /> Within Limit
                              </>
                            )}
                          </Badge>
                        </div>
                      </div>

                      {/* Lower Section (Divider & Footer Metadata) */}
                      {(item.resetDate || item.note) && (
                        <div className="pt-2.5 border-t border-border/50 flex items-center justify-between text-xs text-muted-foreground">
                          {item.resetDate ? (
                            <span className="flex items-center gap-1 font-medium">
                              <Calendar className="h-3.5 w-3.5 text-muted-foreground/70" /> Resets on {formatDate(item.resetDate)}
                            </span>
                          ) : (
                            <span className="font-medium text-muted-foreground/80 leading-tight">{item.note}</span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="p-8 rounded-xl border border-border bg-card text-center space-y-2">
              <AlertCircle className="h-6 w-6 text-rose-500 mx-auto" />
              <h3 className="font-bold text-sm text-foreground">Unable to load usage data</h3>
              <p className="text-xs text-muted-foreground">Please refresh the page or try again later.</p>
            </div>
          )}
        </div>
      </DashboardLayout>
    </PremiumProtection>
  );
}
