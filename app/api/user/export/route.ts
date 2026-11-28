import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/middleware";
import { routeError } from "@/lib/api-route";

/** Download the signed-in account's data. Passwords and tokens are left out. */
export async function GET(request: NextRequest) {
  try {
    const auth = await requireAuth(request);
    const userId = auth.userId;

    const [user, subscription, chatbots, leads, tickets, conversations, knowledge] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, email: true, name: true, role: true, createdAt: true, emailVerified: true },
      }),
      prisma.subscription.findUnique({
        where: { userId },
        select: {
          plan: true,
          status: true,
          billingCountry: true,
          billingState: true,
          billingAddress: true,
          gstin: true,
          tradeName: true,
          currentPeriodStart: true,
          currentPeriodEnd: true,
        },
      }),
      prisma.chatbot.findMany({
        where: { userId },
        select: { id: true, name: true, websiteUrl: true, isActive: true, createdAt: true },
      }),
      prisma.lead.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: 1000,
      }),
      prisma.ticket.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: 200,
        include: { messages: { where: { isInternal: false }, orderBy: { createdAt: "asc" } } },
      }),
      prisma.conversation.findMany({
        where: { chatbot: { userId } },
        orderBy: { updatedAt: "desc" },
        take: 500,
        include: {
          chatbot: { select: { name: true } },
          messages: { orderBy: { createdAt: "asc" }, take: 200 },
        },
      }),
      prisma.knowledgeBase.findMany({
        where: { chatbot: { userId } },
        select: { id: true, chatbotId: true, title: true, content: true, category: true, createdAt: true },
        take: 500,
      }),
    ]);

    const body = JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        user,
        subscription,
        chatbots,
        leads,
        tickets,
        conversations,
        knowledge,
      },
      null,
      2
    );

    return new NextResponse(body, {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="ics-data-export.json"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    return routeError("Data export error:", error, "Failed to export your data");
  }
}
