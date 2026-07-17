import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const token = request.headers.get("authorization")?.split(" ")[1];
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await verifyToken(token);
    if (!user) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    // Get all leads for the user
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

    // Calculate statistics
    const totalLeads = leads.length;
    const newLeads = leads.filter((l) => l.status === "NEW").length;
    const qualifiedLeads = leads.filter((l) => l.status === "QUALIFIED").length;
    const wonLeads = leads.filter((l) => l.status === "WON").length;
    const lostLeads = leads.filter((l) => l.status === "LOST").length;

    // Calculate total value and weighted value
    const totalValue = leads.reduce((sum, lead) => sum + (lead.value || 0), 0);
    const weightedValue = leads.reduce(
      (sum, lead) =>
        sum + (lead.value || 0) * ((lead.probability || 0) / 100),
      0
    );

    // Status breakdown
    const statusBreakdown = {
      NEW: leads.filter((l) => l.status === "NEW").length,
      CONTACTED: leads.filter((l) => l.status === "CONTACTED").length,
      QUALIFIED: leads.filter((l) => l.status === "QUALIFIED").length,
      NEGOTIATING: leads.filter((l) => l.status === "NEGOTIATING").length,
      WON: leads.filter((l) => l.status === "WON").length,
      LOST: leads.filter((l) => l.status === "LOST").length,
    };

    // Source breakdown
    const sourceBreakdown = {
      CHATBOT: leads.filter((l) => l.source === "CHATBOT").length,
      WEBSITE: leads.filter((l) => l.source === "WEBSITE").length,
      EMAIL: leads.filter((l) => l.source === "EMAIL").length,
      PHONE: leads.filter((l) => l.source === "PHONE").length,
      SOCIAL_MEDIA: leads.filter((l) => l.source === "SOCIAL_MEDIA").length,
      REFERRAL: leads.filter((l) => l.source === "REFERRAL").length,
      OTHER: leads.filter((l) => l.source === "OTHER").length,
    };

    // Calculate conversion rate
    const conversionRate =
      totalLeads > 0 ? ((wonLeads / totalLeads) * 100).toFixed(2) : "0";

    // Get leads from last 30 days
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

      const count = leads.filter(
        (l) => l.createdAt >= date && l.createdAt < nextDate
      ).length;

      leadsTrend.push({
        date: date.toISOString().split("T")[0],
        count,
      });
    }

    // Calculate average confidence
    const avgConfidence = leads.length > 0
      ? Math.round(leads.reduce((sum, lead) => sum + (lead.probability || 0), 0) / leads.length)
      : 0;

    return NextResponse.json({
      totalLeads,
      newLeads,
      qualifiedLeads,
      wonLeads,
      lostLeads,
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
    console.error("Get leads stats error:", error);
    return NextResponse.json(
      { error: "Failed to fetch lead statistics" },
      { status: 500 }
    );
  }
}

