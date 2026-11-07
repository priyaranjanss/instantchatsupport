"use client";

import { Gauge, Trophy, Users, Wallet } from "lucide-react";
import { LeadStats } from "@/types/lead";
import { StatStrip, formatNumber } from "@/components/console/page";

export const formatLeadValue = (value?: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value ?? 0);

export function LeadKpiCards({
  stats,
  autoCapturedCount,
  loading,
}: {
  stats: LeadStats | null;
  autoCapturedCount: number;
  loading?: boolean;
}) {
  return (
    <StatStrip
      loading={loading}
      items={[
        {
          label: "Total leads",
          value: formatNumber(stats?.totalLeads),
          hint: `${formatNumber(autoCapturedCount)} captured by AI`,
          icon: Users,
        },
        {
          label: "Pipeline value",
          value: formatLeadValue(stats?.totalValue),
          hint: `${formatLeadValue(stats?.weightedValue)} weighted`,
          icon: Wallet,
        },
        {
          label: "Win rate",
          value: `${stats?.conversionRate ?? 0}%`,
          hint: `${formatNumber(stats?.wonLeads)} won`,
          icon: Trophy,
        },
        {
          label: "AI confidence",
          value: `${stats?.avgConfidence ?? 0}%`,
          hint: "Average closing score",
          icon: Gauge,
        },
      ]}
    />
  );
}
