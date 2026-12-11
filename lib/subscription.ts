import { prisma } from "./prisma";
import { BILLABLE_BOT_MESSAGE, COUNTED_CONVERSATION } from "@/lib/billing-rules";
import { effectivePlanFromSubscription, ensureFreeSubscription } from "./subscription-access";

type Plan = "FREE" | "STARTER" | "PROFESSIONAL" | "ENTERPRISE";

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

// Plan limits come from the single SiteSettings row and are edited rarely, but
// every message and conversation creation reads them. On a database where each
// round trip costs over a hundred milliseconds, a short cache is the difference
// between a visible delay and none. Super-admin edits take up to this long to
// apply.
const SITE_SETTINGS_TTL_MS = 30_000;
let siteSettingsCache: { plans: any; expiresAt: number } | null = null;

async function subscriptionPlansFromSettings(): Promise<any> {
  const now = Date.now();
  if (siteSettingsCache && siteSettingsCache.expiresAt > now) return siteSettingsCache.plans;

  const siteSettings = await prisma.siteSettings.findFirst();
  const plans = (siteSettings?.subscriptionPlans as any) ?? null;
  siteSettingsCache = { plans, expiresAt: now + SITE_SETTINGS_TTL_MS };
  return plans;
}

// Function that returns limits for each plan (reads from database)
export async function getPlanLimits(plan: Plan): Promise<PlanLimits> {
  try {
    // Get site settings from database
    const planData = (await subscriptionPlansFromSettings())?.[plan];

    if (planData?.limits) {
      // Use limits from database, falling back per-field to defaults
      const fallback = defaultPlanLimits[plan];
      return {
        maxChatbots: planData.limits.maxChatbots ?? fallback.maxChatbots,
        maxConversationsPerMonth:
          planData.limits.maxConversationsPerMonth ?? fallback.maxConversationsPerMonth,
        maxMessagesPerConversation:
          planData.limits.maxMessagesPerConversation ?? fallback.maxMessagesPerConversation,
        maxAiResponsesPerMonth:
          planData.limits.maxAiResponsesPerMonth ?? fallback.maxAiResponsesPerMonth,
        maxLeadsPerMonth: planData.limits.maxLeadsPerMonth ?? fallback.maxLeadsPerMonth,
      };
    }

    return defaultPlanLimits[plan] || defaultPlanLimits.FREE;
  } catch (error) {
    console.error("Error fetching plan limits from database:", error);
    // Return default limits on error
    return defaultPlanLimits[plan] || defaultPlanLimits.FREE;
  }
}

/** FREE limits apply when the subscription is missing, expired, or unpaid. */
function effectivePlan(
  subscription: {
    status: string;
    plan: string;
    currentPeriodEnd?: Date | null;
    razorpayPaymentId?: string | null;
  } | null
): Plan {
  return effectivePlanFromSubscription(subscription);
}

function monthBounds() {
  const now = new Date();
  return {
    startOfMonth: new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0),
    endOfMonth: new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999),
  };
}

const limitCheckFailed = {
  currentCount: 0,
  maxAllowed: 0,
  plan: "FREE",
  error: "An error occurred during limit check",
};

// Function to check user's chatbot limit
export async function checkChatbotLimit(userId: string): Promise<{
  canCreate: boolean;
  currentCount: number;
  maxAllowed: number;
  plan: string;
  error?: string;
}> {
  try {
    const subscription = await ensureFreeSubscription(userId);
    const plan = effectivePlan(subscription);
    const limits = await getPlanLimits(plan);
    const currentCount = await prisma.chatbot.count({ where: { userId } });

    // Unlimited for Enterprise plan
    if (limits.maxChatbots === -1) {
      return { canCreate: true, currentCount, maxAllowed: -1, plan };
    }

    const canCreate = currentCount < limits.maxChatbots;

    return {
      canCreate,
      currentCount,
      maxAllowed: limits.maxChatbots,
      plan,
      error: canCreate
        ? undefined
        : `You have reached your plan limit. Maximum ${limits.maxChatbots} chatbots can be created.`,
    };
  } catch (error) {
    return { canCreate: false, ...limitCheckFailed };
  }
}

type MonthlyLimit = {
  allowed: boolean;
  currentCount: number;
  maxAllowed: number;
  plan: string;
  error?: string;
  resetDate?: Date;
};

/**
 * Shared monthly-quota check. `falsyIsUnlimited` mirrors the optional limit
 * fields, where a missing or zero value has always meant "no cap".
 */
async function checkMonthlyLimit(
  userId: string,
  pickLimit: (limits: PlanLimits) => number,
  countThisMonth: (userId: string, gte: Date, lte: Date) => Promise<number>,
  limitMessage: (max: number) => string,
  falsyIsUnlimited: boolean
): Promise<MonthlyLimit> {
  try {
    const subscription = await prisma.subscription.findUnique({
      where: { userId },
    });

    // Apply FREE plan limits if no subscription or not active
    const plan = effectivePlan(subscription);
    const max = pickLimit(await getPlanLimits(plan));

    // Unlimited for Enterprise plan
    if (max === -1 || (falsyIsUnlimited && !max)) {
      return { allowed: true, currentCount: 0, maxAllowed: -1, plan };
    }

    const { startOfMonth, endOfMonth } = monthBounds();
    const currentCount = await countThisMonth(userId, startOfMonth, endOfMonth);
    const allowed = currentCount < max;

    return {
      allowed,
      currentCount,
      maxAllowed: max,
      plan,
      error: allowed ? undefined : limitMessage(max),
      resetDate: endOfMonth,
    };
  } catch (error) {
    return { allowed: false, ...limitCheckFailed };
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

  const { allowed, ...rest } = await checkMonthlyLimit(
    userId,
    (limits) => limits.maxConversationsPerMonth,
    (id, gte, lte) =>
      prisma.conversation.count({
        where: { chatbot: { userId: id }, createdAt: { gte, lte }, ...COUNTED_CONVERSATION },
      }),
    (max) =>
      `You have reached your monthly conversation limit. Maximum ${max} conversations can be created.`,
    false
  );

  return { canCreate: allowed, ...rest };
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
  const { allowed, ...rest } = await checkMonthlyLimit(
    userId,
    (limits) => limits.maxAiResponsesPerMonth ?? 0,
    (id, gte, lte) =>
      prisma.message.count({
        where: {
          ...BILLABLE_BOT_MESSAGE,
          conversation: { chatbot: { userId: id } },
          createdAt: { gte, lte },
        },
      }),
    (max) =>
      `You have reached your monthly AI response limit. Maximum ${max} AI responses can be sent.`,
    true
  );

  return { canSend: allowed, ...rest };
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
  const { allowed, ...rest } = await checkMonthlyLimit(
    userId,
    (limits) => limits.maxLeadsPerMonth ?? 0,
    (id, gte, lte) =>
      prisma.lead.count({
        where: { chatbot: { userId: id }, createdAt: { gte, lte } },
      }),
    (max) => `You have reached your monthly lead limit. Maximum ${max} leads can be created.`,
    true
  );

  return { canCreate: allowed, ...rest };
}

// Function to check per-conversation message limit
// `knownConversation` lets a route that already loaded the conversation (with
// its chatbot) skip two more round trips on the hottest path in the product.
export async function checkMessageLimit(
  conversationId: string,
  userId: string,
  knownConversation?: { chatbot: { userId: string } | null } | null
): Promise<{
  canSend: boolean;
  currentCount: number;
  maxAllowed: number;
  plan: string;
  error?: string;
}> {
  try {
    const conversation = knownConversation !== undefined && knownConversation !== null
      ? knownConversation
      : await prisma.conversation.findUnique({
          where: { id: conversationId },
          include: { chatbot: true },
        });

    if (!conversation?.chatbot) {
      return { canSend: false, currentCount: 0, maxAllowed: 0, plan: "FREE", error: "Conversation not found" };
    }

    if (conversation.chatbot.userId !== userId) {
      return { canSend: false, currentCount: 0, maxAllowed: 0, plan: "FREE", error: "Forbidden" };
    }

    // Every capped plan needs the transcript count, so it is fetched beside the
    // subscription instead of after it: one round trip saved on each send.
    const [subscription, currentCount] = await Promise.all([
      prisma.subscription.findUnique({ where: { userId: conversation.chatbot.userId } }),
      prisma.message.count({ where: { conversationId } }),
    ]);

    const plan = effectivePlan(subscription);
    const limits = await getPlanLimits(plan);
    const maxMessages = limits.maxMessagesPerConversation;

    if (maxMessages === -1 || !maxMessages) {
      return { canSend: true, currentCount: 0, maxAllowed: -1, plan };
    }

    const canSend = currentCount < maxMessages;

    return {
      canSend,
      currentCount,
      maxAllowed: maxMessages,
      plan,
      error: canSend
        ? undefined
        : `You have reached the message limit for this conversation. Maximum ${maxMessages} messages per conversation.`,
    };
  } catch (error) {
    return { canSend: false, currentCount: 0, maxAllowed: 0, plan: "FREE", error: "An error occurred during message limit check" };
  }
}
