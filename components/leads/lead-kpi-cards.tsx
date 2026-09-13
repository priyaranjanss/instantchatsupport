"use client";

import { LeadStats } from "@/types/lead";
import { Users, DollarSign, Award, Sparkles, TrendingUp, ArrowUpRight } from "lucide-react";

interface LeadKpiCardsProps {
  stats: LeadStats | null;
  autoCapturedCount: number;
}

export function LeadKpiCards({ stats, autoCapturedCount }: LeadKpiCardsProps) {
  const formatCurrency = (val?: number) => {
    if (val === undefined || val === null) return "$0";
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(val);
  };

  const totalLeads = stats?.totalLeads || 0;
  const totalValue = stats?.totalValue || 0;
  const weightedValue = stats?.weightedValue || 0;
  const wonLeads = stats?.wonLeads || 0;
  const conversionRate = stats?.conversionRate ? String(stats.conversionRate) : "0";
  const avgConfidence = stats?.avgConfidence || 0;

  const cards = [
    {
      title: "Total Leads",
      value: totalLeads.toLocaleString(),
      subtext: `${autoCapturedCount} AI Auto-Captured`,
      icon: Users,
      glow: "from-blue-500/30 to-indigo-500/20",
      iconBg: "bg-blue-500/15 text-blue-600 border border-blue-500/25 dark:bg-blue-500/25 dark:text-blue-400 dark:border-blue-500/35",
      badge: "+Active Pipeline",
    },
    {
      title: "Pipeline Value",
      value: formatCurrency(totalValue),
      subtext: `Est. Weighted: ${formatCurrency(weightedValue)}`,
      icon: DollarSign,
      glow: "from-emerald-500/30 to-teal-500/20",
      iconBg: "bg-emerald-500/15 text-emerald-600 border border-emerald-500/25 dark:bg-emerald-500/25 dark:text-emerald-400 dark:border-emerald-500/35",
      badge: "Gross Revenue",
    },
    {
      title: "Win Rate",
      value: `${conversionRate}%`,
      subtext: `${wonLeads} deals won`,
      icon: Award,
      glow: "from-violet-500/30 to-purple-500/20",
      iconBg: "bg-violet-500/15 text-violet-600 border border-violet-500/25 dark:bg-violet-500/25 dark:text-violet-400 dark:border-violet-500/35",
      badge: "Conversion",
    },
    {
      title: "AI Confidence",
      value: `${avgConfidence}%`,
      subtext: "Avg. deal closing score",
      icon: Sparkles,
      glow: "from-amber-500/30 to-orange-500/20",
      iconBg: "bg-amber-500/15 text-amber-600 border border-amber-500/25 dark:bg-amber-500/25 dark:text-amber-400 dark:border-amber-500/35",
      badge: "AI Powered",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {cards.map((card, i) => {
        const Icon = card.icon;
        return (
          <div
            key={i}
            className="group relative overflow-hidden rounded-sm border border-border bg-card p-4 transition-all duration-300 hover:shadow-md hover:border-primary/30"
          >
            <div className="flex items-center justify-between mb-2 relative z-10">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {card.title}
              </span>
              <div className={`flex h-9 w-9 items-center justify-center rounded-sm ${card.iconBg} shadow-2xs transition-transform duration-300 group-hover:scale-110`}>
                <Icon className="h-4.5 w-4.5" />
              </div>
            </div>

            <div className="flex items-baseline gap-2">
              <h3 className="text-2xl font-extrabold tracking-tight text-foreground">
                {card.value}
              </h3>
            </div>

            <div className="mt-2 flex items-center justify-between text-xs">
              <span className="text-muted-foreground truncate">{card.subtext}</span>
              <span className="inline-flex items-center text-[10px] font-semibold px-2 py-0.5 rounded-full bg-muted text-foreground border border-border">
                {card.badge}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
