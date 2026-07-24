import { NextRequest, NextResponse } from "next/server";
import { prisma } from "./prisma";
import { requireAuth } from "./middleware";

// Middleware that checks subscription status
export async function requireSubscription(
  request: NextRequest,
  minimumPlan: "STARTER" | "PROFESSIONAL" | "ENTERPRISE" = "STARTER"
) {
  try {
    // First authenticate user
    const user = await requireAuth(request);
    
    // Check user's subscription
    const subscription = await prisma.subscription.findUnique({
      where: { userId: user.userId },
    });
    
    // If no subscription
    if (!subscription) {
      return NextResponse.json(
        { error: "This feature requires a paid subscription" },
        { status: 403 }
      );
    }
    
    // Check plan level
    const planLevels: Record<string, number> = {
      STARTER: 1,
      PROFESSIONAL: 2,
      ENTERPRISE: 3,
    };
    
    const userPlanLevel = planLevels[subscription.plan] || 0;
    const requiredPlanLevel = planLevels[minimumPlan] || 0;
    
    if (userPlanLevel < requiredPlanLevel) {
      return NextResponse.json(
        { 
          error: `This feature requires a ${minimumPlan} subscription or higher`,
          currentPlan: subscription.plan,
          requiredPlan: minimumPlan
        },
        { status: 403 }
      );
    }
    
    // Check if subscription is active
    if (subscription.status !== "ACTIVE" && subscription.status !== "TRIALING") {
      return NextResponse.json(
        { 
          error: "Your subscription is not active",
          status: subscription.status
        },
        { status: 403 }
      );
    }
    
    return user;
  } catch (error) {
    // requireAuth will throw an error, but let's check anyway
    if (error instanceof Error) {
      return NextResponse.json(
        { error: error.message },
        { status: 401 }
      );
    }
    return NextResponse.json(
      { error: "Authentication required" },
      { status: 401 }
    );
  }
}

// Helper function to check user's subscription status
export async function checkSubscriptionAccess(
  userId: string,
  minimumPlan: "STARTER" | "PROFESSIONAL" | "ENTERPRISE" = "STARTER"
): Promise<{ 
  hasAccess: boolean;
  currentPlan?: string;
  status?: string;
  error?: string;
}> {
  try {
    const subscription = await prisma.subscription.findUnique({
      where: { userId },
    });
    
    if (!subscription) {
      return { 
        hasAccess: false,
        error: "No subscription found"
      };
    }
    
    // Check plan level
    const planLevels: Record<string, number> = {
      STARTER: 1,
      PROFESSIONAL: 2,
      ENTERPRISE: 3,
    };
    
    const userPlanLevel = planLevels[subscription.plan] || 0;
    const requiredPlanLevel = planLevels[minimumPlan] || 0;
    
    const hasAccess = 
      userPlanLevel >= requiredPlanLevel && 
      (subscription.status === "ACTIVE" || subscription.status === "TRIALING");
    
    return {
      hasAccess,
      currentPlan: subscription.plan,
      status: subscription.status,
      error: hasAccess ? undefined : "Subscription level or status is insufficient"
    };
  } catch (error) {
    return {
      hasAccess: false,
      error: "Error checking subscription"
    };
  }
}

// Interface defining plan limits
export interface PlanLimits {
  maxChatbots: number; // -1 = unlimited
  maxConversationsPerMonth: number; // -1 = unlimited
  maxMessagesPerConversation?: number; // -1 = unlimited
  maxAiResponsesPerMonth?: number; // -1 = unlimited
  maxLeadsPerMonth?: number; // -1 = unlimited
}

// Default plan limits
const defaultPlanLimits: Record<string, PlanLimits> = {
  FREE: {
    maxChatbots: 1,
    maxConversationsPerMonth: 50,
    maxMessagesPerConversation: 100,
    maxAiResponsesPerMonth: 200,
    maxLeadsPerMonth: 25,
  },
  STARTER: {
    maxChatbots: 3,
    maxConversationsPerMonth: 500,
    maxMessagesPerConversation: 500,
    maxAiResponsesPerMonth: 2000,
    maxLeadsPerMonth: 250,
  },
  PROFESSIONAL: {
    maxChatbots: 10,
    maxConversationsPerMonth: 2000,
    maxMessagesPerConversation: 1000,
    maxAiResponsesPerMonth: 10000,
    maxLeadsPerMonth: 1000,
  },
  ENTERPRISE: {
    maxChatbots: -1, // Unlimited
    maxConversationsPerMonth: -1, // Unlimited
    maxMessagesPerConversation: -1, // Unlimited
    maxAiResponsesPerMonth: -1, // Unlimited
    maxLeadsPerMonth: -1, // Unlimited
  },
};

// Function that returns limits for each plan (reads from database)
export async function getPlanLimits(plan: "FREE" | "STARTER" | "PROFESSIONAL" | "ENTERPRISE"): Promise<PlanLimits> {
  try {
    // Get site settings from database
    const siteSettings = await prisma.siteSettings.findFirst();
    
    if (siteSettings?.subscriptionPlans) {
      const plans = siteSettings.subscriptionPlans as any;
      const planData = plans[plan];
      
      if (planData?.limits) {
        // Use limits from database
        return {
          maxChatbots: planData.limits.maxChatbots ?? defaultPlanLimits[plan].maxChatbots,
          maxConversationsPerMonth: planData.limits.maxConversationsPerMonth ?? defaultPlanLimits[plan].maxConversationsPerMonth,
          maxMessagesPerConversation: planData.limits.maxMessagesPerConversation ?? defaultPlanLimits[plan].maxMessagesPerConversation,
          maxAiResponsesPerMonth: planData.limits.maxAiResponsesPerMonth ?? defaultPlanLimits[plan].maxAiResponsesPerMonth,
          maxLeadsPerMonth: planData.limits.maxLeadsPerMonth ?? defaultPlanLimits[plan].maxLeadsPerMonth,
        };
      }
    }
    
    // Return default limits
    return defaultPlanLimits[plan] || defaultPlanLimits.FREE;
  } catch (error) {
    console.error("Error fetching plan limits from database:", error);
    // Return default limits on error
    return defaultPlanLimits[plan] || defaultPlanLimits.FREE;
  }
}

// Synchronous version (for legacy code compatibility - returns default values)
export function getPlanLimitsSync(plan: "FREE" | "STARTER" | "PROFESSIONAL" | "ENTERPRISE"): PlanLimits {
  return defaultPlanLimits[plan] || defaultPlanLimits.FREE;
}

// Function to check user's chatbot limit
export async function checkChatbotLimit(userId: string): Promise<{
  canCreate: boolean;
  currentCount: number;
  maxAllowed: number;
  plan: string;
  error?: string;
}> {
  try {
    const subscription = await prisma.subscription.findUnique({
      where: { userId },
    });

    if (!subscription) {
      return {
        canCreate: false,
        currentCount: 0,
        maxAllowed: 0,
        plan: "STARTER",
        error: "Subscription not found",
      };
    }

    // Check if subscription is active
    if (subscription.status !== "ACTIVE" && subscription.status !== "TRIALING") {
      return {
        canCreate: false,
        currentCount: 0,
        maxAllowed: 0,
        plan: subscription.plan,
        error: "Your subscription is not active",
      };
    }

    const limits = await getPlanLimits(subscription.plan as "FREE" | "STARTER" | "PROFESSIONAL" | "ENTERPRISE");
    const currentCount = await prisma.chatbot.count({
      where: { userId },
    });

    // Unlimited for Enterprise plan
    if (limits.maxChatbots === -1) {
      return {
        canCreate: true,
        currentCount,
        maxAllowed: -1,
        plan: subscription.plan,
      };
    }

    const canCreate = currentCount < limits.maxChatbots;

    return {
      canCreate,
      currentCount,
      maxAllowed: limits.maxChatbots,
      plan: subscription.plan,
      error: canCreate ? undefined : `You have reached your plan limit. Maximum ${limits.maxChatbots} chatbots can be created.`,
    };
  } catch (error) {
    return {
      canCreate: false,
      currentCount: 0,
      maxAllowed: 0,
      plan: "FREE",
      error: "An error occurred during limit check",
    };
  }
}

// Function to check user's monthly conversation limit
export async function checkConversationLimit(userId: string): Promise<{
  canCreate: boolean;
  currentCount: number;
  maxAllowed: number;
  plan: string;
  error?: string;
  resetDate?: Date;
}> {
  try {
    // Check userId
    if (!userId) {
      return {
        canCreate: false,
        currentCount: 0,
        maxAllowed: 0,
        plan: "STARTER",
        error: "User ID is required",
      };
    }

    const subscription = await prisma.subscription.findUnique({
      where: { userId },
    });

    // Apply FREE plan limits if no subscription or not active
    let plan: "FREE" | "STARTER" | "PROFESSIONAL" | "ENTERPRISE" = "FREE";
    
    if (subscription) {
      const isActive = subscription.status === "ACTIVE" || subscription.status === "TRIALING";
      // Use subscription plan if active, otherwise apply FREE plan limits
      plan = isActive ? (subscription.plan as "FREE" | "STARTER" | "PROFESSIONAL" | "ENTERPRISE") : "FREE";
    }

    const limits = await getPlanLimits(plan);

    // Unlimited for Enterprise plan
    if (limits.maxConversationsPerMonth === -1) {
      return {
        canCreate: true,
        currentCount: 0,
        maxAllowed: -1,
        plan: plan,
      };
    }

    // Calculate start of this month
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

    // Count user's conversations this month
    const currentCount = await prisma.conversation.count({
      where: {
        chatbot: {
          userId,
        },
        createdAt: {
          gte: startOfMonth,
          lte: endOfMonth,
        },
      },
    });

    const canCreate = limits.maxConversationsPerMonth === -1 || currentCount < limits.maxConversationsPerMonth;

    return {
      canCreate,
      currentCount,
      maxAllowed: limits.maxConversationsPerMonth,
      plan: plan,
      error: canCreate ? undefined : `You have reached your monthly conversation limit. Maximum ${limits.maxConversationsPerMonth} conversations can be created.`,
      resetDate: endOfMonth,
    };
  } catch (error) {
    return {
      canCreate: false,
      currentCount: 0,
      maxAllowed: 0,
      plan: "FREE",
      error: "An error occurred during limit check",
    };
  }
}

// Function to check user's monthly AI response limit
export async function checkAiResponseLimit(userId: string): Promise<{
  canSend: boolean;
  currentCount: number;
  maxAllowed: number;
  plan: string;
  error?: string;
  resetDate?: Date;
}> {
  try {
    const subscription = await prisma.subscription.findUnique({
      where: { userId },
    });

    // Apply FREE plan limits if no subscription or not active
    let plan: "FREE" | "STARTER" | "PROFESSIONAL" | "ENTERPRISE" = "FREE";
    
    if (subscription) {
      const isActive = subscription.status === "ACTIVE" || subscription.status === "TRIALING";
      // Use subscription plan if active, otherwise apply FREE plan limits
      plan = isActive ? (subscription.plan as "FREE" | "STARTER" | "PROFESSIONAL" | "ENTERPRISE") : "FREE";
    }

    const limits = await getPlanLimits(plan);

    // Unlimited for Enterprise plan
    if (limits.maxAiResponsesPerMonth === -1 || !limits.maxAiResponsesPerMonth) {
      return {
        canSend: true,
        currentCount: 0,
        maxAllowed: -1,
        plan: plan,
      };
    }

    // Calculate start of this month
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

    // Count user's AI responses (BOT messages) this month
    const currentCount = await prisma.message.count({
      where: {
        sender: "BOT",
        conversation: {
          chatbot: {
            userId,
          },
        },
        createdAt: {
          gte: startOfMonth,
          lte: endOfMonth,
        },
      },
    });

    const canSend = limits.maxAiResponsesPerMonth === -1 || currentCount < limits.maxAiResponsesPerMonth;

    return {
      canSend,
      currentCount,
      maxAllowed: limits.maxAiResponsesPerMonth || -1,
      plan: plan,
      error: canSend ? undefined : `You have reached your monthly AI response limit. Maximum ${limits.maxAiResponsesPerMonth} AI responses can be sent.`,
      resetDate: endOfMonth,
    };
  } catch (error) {
    return {
      canSend: false,
      currentCount: 0,
      maxAllowed: 0,
      plan: "FREE",
      error: "An error occurred during limit check",
    };
  }
}

// Function to check user's monthly lead limit
export async function checkLeadLimit(userId: string): Promise<{
  canCreate: boolean;
  currentCount: number;
  maxAllowed: number;
  plan: string;
  error?: string;
  resetDate?: Date;
}> {
  try {
    const subscription = await prisma.subscription.findUnique({
      where: { userId },
    });

    // Apply FREE plan limits if no subscription or not active
    let plan: "FREE" | "STARTER" | "PROFESSIONAL" | "ENTERPRISE" = "FREE";
    
    if (subscription) {
      const isActive = subscription.status === "ACTIVE" || subscription.status === "TRIALING";
      // Use subscription plan if active, otherwise apply FREE plan limits
      plan = isActive ? (subscription.plan as "FREE" | "STARTER" | "PROFESSIONAL" | "ENTERPRISE") : "FREE";
    }

    const limits = await getPlanLimits(plan);

    // Unlimited for Enterprise plan
    if (limits.maxLeadsPerMonth === -1 || !limits.maxLeadsPerMonth) {
      return {
        canCreate: true,
        currentCount: 0,
        maxAllowed: -1,
        plan: plan,
      };
    }

    // Calculate start of this month
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

    // Count user's leads this month
    const currentCount = await prisma.lead.count({
      where: {
        chatbot: {
          userId,
        },
        createdAt: {
          gte: startOfMonth,
          lte: endOfMonth,
        },
      },
    });

    const canCreate = limits.maxLeadsPerMonth === -1 || currentCount < limits.maxLeadsPerMonth;

    return {
      canCreate,
      currentCount,
      maxAllowed: limits.maxLeadsPerMonth || -1,
      plan: plan,
      error: canCreate ? undefined : `You have reached your monthly lead limit. Maximum ${limits.maxLeadsPerMonth} leads can be created.`,
      resetDate: endOfMonth,
    };
  } catch (error) {
    return {
      canCreate: false,
      currentCount: 0,
      maxAllowed: 0,
      plan: "FREE",
      error: "An error occurred during limit check",
    };
  }
}

// Function to check user's message limit (within a conversation)
export async function checkMessageLimit(
  userId: string,
  conversationId: string
): Promise<{
  canSend: boolean;
  currentCount: number;
  maxAllowed: number;
  plan: string;
  error?: string;
}> {
  try {
    const subscription = await prisma.subscription.findUnique({
      where: { userId },
    });

    if (!subscription) {
      return {
        canSend: false,
        currentCount: 0,
        maxAllowed: 0,
        plan: "STARTER",
        error: "Subscription not found",
      };
    }

    const limits = await getPlanLimits(subscription.plan as "FREE" | "STARTER" | "PROFESSIONAL" | "ENTERPRISE");

    // Unlimited for Enterprise plan
    if (limits.maxMessagesPerConversation === -1) {
      return {
        canSend: true,
        currentCount: 0,
        maxAllowed: -1,
        plan: subscription.plan,
      };
    }

    // Count messages in this conversation
    const currentCount = await prisma.message.count({
      where: {
        conversationId,
      },
    });

    const canSend = currentCount < (limits.maxMessagesPerConversation || 100);

    return {
      canSend,
      currentCount,
      maxAllowed: limits.maxMessagesPerConversation || 100,
      plan: subscription.plan,
      error: canSend ? undefined : `You have reached the message limit for this conversation. Maximum ${limits.maxMessagesPerConversation} messages can be sent.`,
    };
  } catch (error) {
    return {
      canSend: false,
      currentCount: 0,
      maxAllowed: 0,
      plan: "FREE",
      error: "An error occurred during limit check",
    };
  }
}
