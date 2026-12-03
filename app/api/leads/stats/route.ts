import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { bearerAuth, routeError } from "@/lib/api-route";

export async function GET(request: NextRequest) {
  try {
    const user = await bearerAuth(request);
    if (user instanceof NextResponse) return user;

    const leads = await prisma.lead.findMany({
      where: { userId: user.userId },
      select: {
        status: true,
        source: true,
        value: true,
        probability: true,
        createdAt: true,
      },
    });

    const byStatus = (status: string) =>
      leads.filter((l) => {
        const value = (l.status || "NEW").toUpperCase();
        return value === status || (status === "NEW" && !["NEW", "CONTACTED", "QUALIFIED", "NEGOTIATING", "WON", "LOST"].includes(value));
      }).length;
    const bySource = (source: string) =>
      leads.filter((l) => l.source === source).length;

    const statusBreakdown = {
      NEW: byStatus("NEW"),
      CONTACTED: byStatus("CONTACTED"),
      QUALIFIED: byStatus("QUALIFIED"),
      NEGOTIATING: byStatus("NEGOTIATING"),
      WON: byStatus("WON"),
      LOST: byStatus("LOST"),
    };

    const sourceBreakdown = {
      CHATBOT: bySource("CHATBOT"),
      WEBSITE: bySource("WEBSITE"),
      EMAIL: bySource("EMAIL"),
      PHONE: bySource("PHONE"),
      SOCIAL_MEDIA: bySource("SOCIAL_MEDIA"),
      REFERRAL: bySource("REFERRAL"),
      OTHER: bySource("OTHER"),
    };

    const totalLeads = leads.length;
    const wonLeads = statusBreakdown.WON;
    const totalValue = leads.reduce((sum, lead) => sum + (lead.value || 0), 0);
    const weightedValue = leads.reduce(
      (sum, lead) => sum + (lead.value || 0) * ((lead.probability || 0) / 100),
      0
    );
    const conversionRate =
      totalLeads > 0 ? ((wonLeads / totalLeads) * 100).toFixed(2) : "0";

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const recentLeads = leads.filter((l) => l.createdAt >= thirtyDaysAgo);

    // Leads trend (last 7 days)
    const leadsTrend = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);
      const nextDate = new Date(date);
      nextDate.setDate(nextDate.getDate() + 1);

      leadsTrend.push({
        date: date.toISOString().split("T")[0],
        count: leads.filter((l) => l.createdAt >= date && l.createdAt < nextDate)
          .length,
      });
    }

    const avgConfidence =
      totalLeads > 0
        ? Math.round(
            leads.reduce((sum, lead) => sum + (lead.probability || 0), 0) /
              totalLeads
          )
        : 0;

    return NextResponse.json({
      totalLeads,
      newLeads: statusBreakdown.NEW,
      qualifiedLeads: statusBreakdown.QUALIFIED,
      wonLeads,
      lostLeads: statusBreakdown.LOST,
      convertedLeads: wonLeads, // For analytics page
      totalValue,
      estimatedValue: totalValue, // For analytics page
      weightedValue,
      avgConfidence, // For analytics page
      conversionRate,
      recentLeadsCount: recentLeads.length,
      statusBreakdown,
      sourceBreakdown,
      leadsTrend,
    });
  } catch (error) {
    return routeError(
      "Get leads stats error:",
      error,
      "Failed to fetch lead statistics"
    );
  }
}
