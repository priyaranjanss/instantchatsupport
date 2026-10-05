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
import { routeError } from "@/lib/api-route";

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

    const VALID_PLANS = ["FREE", "STARTER", "PROFESSIONAL", "ENTERPRISE"] as const;

    let rawPlan: typeof VALID_PLANS[number] = "FREE";
    if (subscription) {
      const candidate = subscription.plan as typeof VALID_PLANS[number];
      rawPlan = VALID_PLANS.includes(candidate) ? candidate : "FREE";
    }

    const isExpired = subscription ? !!(
      subscription.currentPeriodEnd && new Date() > new Date(subscription.currentPeriodEnd)
    ) : false;
    const isActive = subscription
      ? subscription.status === "ACTIVE" ||
        subscription.status === "TRIALING" ||
        (subscription.status === "CANCELED" && !isExpired)
      : false;

    const effectivePlanForLimits = isActive ? rawPlan : "FREE";
    const planLimits = await getPlanLimits(effectivePlanForLimits);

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
        name: rawPlan,
        effectivePlan: effectivePlanForLimits,
        limits: planLimits,
      },
    });
  } catch (error) {
    return routeError("Get limits error:", error, "An error occurred");
  }
}
