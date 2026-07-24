import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/middleware";
import {
  checkChatbotLimit,
  checkConversationLimit,
  checkAiResponseLimit,
  checkLeadLimit,
  getPlanLimits
} from "@/lib/subscription";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth(request);

    // Check all limits
    const [chatbotLimit, conversationLimit, aiResponseLimit, leadLimit] = await Promise.all([
      checkChatbotLimit(user.userId),
      checkConversationLimit(user.userId),
      checkAiResponseLimit(user.userId),
      checkLeadLimit(user.userId),
    ]);

    // Get plan limits
    const subscription = await prisma.subscription.findUnique({
      where: { userId: user.userId },
    });

    let plan: "FREE" | "STARTER" | "PROFESSIONAL" | "ENTERPRISE" = "FREE";
    if (subscription) {
      const isExpired = subscription.currentPeriodEnd && new Date() > subscription.currentPeriodEnd;
      const isActive = subscription.status === "ACTIVE" ||
        subscription.status === "TRIALING" ||
        (subscription.status === "CANCELED" && !isExpired);
      plan = isActive ? (subscription.plan as "FREE" | "STARTER" | "PROFESSIONAL" | "ENTERPRISE") : "FREE";
    }

    const planLimits = await getPlanLimits(plan);

    // Calculate start of this month
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

    // Get total message count (this month)
    const totalMessagesThisMonth = await prisma.message.count({
      where: {
        conversation: {
          chatbot: {
            userId: user.userId,
          },
        },
        createdAt: {
          gte: startOfMonth,
          lte: endOfMonth,
        },
      },
    });

    return NextResponse.json({
      chatbot: {
        current: chatbotLimit.currentCount,
        max: chatbotLimit.maxAllowed,
        plan: chatbotLimit.plan,
        canCreate: chatbotLimit.canCreate,
        percentage: chatbotLimit.maxAllowed === -1 ? 0 : Math.round((chatbotLimit.currentCount / chatbotLimit.maxAllowed) * 100),
      },
      conversation: {
        current: conversationLimit.currentCount,
        max: conversationLimit.maxAllowed,
        plan: conversationLimit.plan,
        canCreate: conversationLimit.canCreate,
        resetDate: conversationLimit.resetDate,
        percentage: conversationLimit.maxAllowed === -1 ? 0 : Math.round((conversationLimit.currentCount / conversationLimit.maxAllowed) * 100),
      },
      aiResponse: {
        current: aiResponseLimit.currentCount,
        max: aiResponseLimit.maxAllowed,
        plan: aiResponseLimit.plan,
        canSend: aiResponseLimit.canSend,
        resetDate: aiResponseLimit.resetDate,
        percentage: aiResponseLimit.maxAllowed === -1 ? 0 : Math.round((aiResponseLimit.currentCount / aiResponseLimit.maxAllowed) * 100),
      },
      lead: {
        current: leadLimit.currentCount,
        max: leadLimit.maxAllowed,
        plan: leadLimit.plan,
        canCreate: leadLimit.canCreate,
        resetDate: leadLimit.resetDate,
        percentage: leadLimit.maxAllowed === -1 ? 0 : Math.round((leadLimit.currentCount / leadLimit.maxAllowed) * 100),
      },
      message: {
        current: totalMessagesThisMonth,
        max: planLimits.maxMessagesPerConversation || -1,
        percentage: 0, // Message limit is per-conversation, no overall percentage
      },
      plan: {
        name: plan,
        limits: planLimits,
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "An error occurred" },
      { status: error.message === "Unauthorized" ? 401 : 500 }
    );
  }
}

