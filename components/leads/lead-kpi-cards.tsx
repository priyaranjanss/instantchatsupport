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
      color: "from-blue-500/10 to-indigo-500/10 border-blue-500/20 text-blue-600 dark:text-blue-400",
      iconBg: "bg-blue-500/10 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400",
      badge: "+Active Pipeline",
    },
    {
      title: "Pipeline Value",
      value: formatCurrency(totalValue),
      subtext: `Est. Weighted: ${formatCurrency(weightedValue)}`,
      icon: DollarSign,
      color: "from-emerald-500/10 to-teal-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400",
      iconBg: "bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400",
      badge: "Gross Revenue",
    },
    {
      title: "Win Rate",
      value: `${conversionRate}%`,
      subtext: `${wonLeads} deals won`,
      icon: Award,
      color: "from-violet-500/10 to-purple-500/10 border-violet-500/20 text-violet-600 dark:text-violet-400",
      iconBg: "bg-violet-500/10 text-violet-600 dark:bg-violet-500/20 dark:text-violet-400",
      badge: "Conversion",
    },
    {
      title: "AI Confidence",
      value: `${avgConfidence}%`,
      subtext: "Avg. deal closing score",
      icon: Sparkles,
      color: "from-amber-500/10 to-orange-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400",
      iconBg: "bg-amber-500/10 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400",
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
            className="group relative overflow-hidden rounded-xl border border-border bg-card p-4 transition-all duration-300 hover:shadow-md hover:border-primary/30"
          >
            <div className={`absolute top-0 right-0 w-24 h-24 bg-gradient-to-br ${card.color} opacity-30 rounded-bl-full pointer-events-none transition-transform duration-300 group-hover:scale-110`} />
            
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {card.title}
              </span>
              <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${card.iconBg} transition-transform group-hover:scale-110`}>
                <Icon className="h-4 w-4" />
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
