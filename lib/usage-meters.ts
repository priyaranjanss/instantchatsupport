import { prisma } from "@/lib/prisma";
import { getSubscriptionState, ensureFreeSubscription } from "@/lib/subscription-access";
import { getPlanLimits, type PlanLimits } from "@/lib/subscription";
import { BILLABLE_BOT_MESSAGE, COUNTED_CONVERSATION } from "@/lib/billing-rules";

/**
 * Usage page snapshot.
 *
 * The old handler ran four limit checks in parallel and then another message
 * count. Each check loaded the subscription and counted through
 * `chatbot.userId`, which is a nested lookup and had no index on Chatbot.userId.
 * On a remote MongoDB that is several sequential round trips plus collection scans,
 * about 2.5–4s. This loads the subscription and the tenant's chatbot ids once,
 * then counts from those ids (and the lead's own userId) together.
 *
 * Repeated views on the same server are served from a 15s per-tenant cache.
 * Enforcement checks do not use this cache.
 */

const CACHE_TTL_MS = 15_000;
const CACHE_MAX = 500;

type Meter = {
  current: number;
  max: number;
  plan: string;
  percentage: number;
  resetDate?: string;
};

export type UsageSnapshot = {
  chatbot: Meter & { canCreate: boolean };
  conversation: Meter & { canCreate: boolean };
  aiResponse: Meter & { canSend: boolean };
  lead: Meter & { canCreate: boolean };
  message: { current: number; max: number; percentage: number };
  plan: {
    name: string;
    billingPlan: string;
    effectivePlan: string;
    hasAccess: boolean;
    status: string | null;
    limits: PlanLimits;
  };
};

const cache = new Map<string, { expiresAt: number; value: UsageSnapshot }>();

function monthBounds(now = new Date()) {
  return {
    start: new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0),
    end: new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999),
  };
}

function percentage(current: number, max: number) {
  if (max === -1) return 0;
  if (!max) return 0;
  return Math.round((current / max) * 100);
}

function remember(userId: string, value: UsageSnapshot) {
  if (cache.size >= CACHE_MAX) {
    const oldest = cache.keys().next().value;
    if (oldest) cache.delete(oldest);
  }
  cache.set(userId, { expiresAt: Date.now() + CACHE_TTL_MS, value });
}

export async function getUsageSnapshot(userId: string): Promise<UsageSnapshot> {
  const hit = cache.get(userId);
  if (hit && hit.expiresAt > Date.now()) return hit.value;

  const { start, end } = monthBounds();
  const [subscription, chatbots] = await Promise.all([
    ensureFreeSubscription(userId),
    prisma.chatbot.findMany({ where: { userId }, select: { id: true } }),
  ]);

  const state = getSubscriptionState(subscription);
  const plan = state.effectivePlan;
  const chatbotIds = chatbots.map((chatbot) => chatbot.id);
  const createdThisMonth = { gte: start, lte: end };
  const tenantConversations = { chatbotId: { in: chatbotIds } };

  const [limits, conversationCount, leadCount, botMessages, allMessages] = await Promise.all([
    getPlanLimits(plan),
    chatbotIds.length === 0
      ? Promise.resolve(0)
      : prisma.conversation.count({
          where: { chatbotId: { in: chatbotIds }, createdAt: createdThisMonth, ...COUNTED_CONVERSATION },
        }),
    prisma.lead.count({
      where: { userId, createdAt: createdThisMonth },
    }),
    chatbotIds.length === 0
      ? Promise.resolve(0)
      : prisma.message.count({
          where: {
            ...BILLABLE_BOT_MESSAGE,
            createdAt: createdThisMonth,
            conversation: tenantConversations,
          },
        }),
    chatbotIds.length === 0
      ? Promise.resolve(0)
      : prisma.message.count({
          where: {
            createdAt: createdThisMonth,
            conversation: { chatbotId: { in: chatbotIds } },
          },
        }),
  ]);

  const chatbotMax = limits.maxChatbots;
  const conversationMax = limits.maxConversationsPerMonth;
  const aiMax = limits.maxAiResponsesPerMonth ?? 0;
  const leadMax = limits.maxLeadsPerMonth ?? 0;
  const aiUnlimited = aiMax === -1 || !aiMax;
  const leadUnlimited = leadMax === -1 || !leadMax;
  const conversationUnlimited = conversationMax === -1;

  const snapshot: UsageSnapshot = {
    chatbot: {
      current: chatbots.length,
      max: chatbotMax,
      plan,
      canCreate: chatbotMax === -1 || chatbots.length < chatbotMax,
      percentage: percentage(chatbots.length, chatbotMax),
    },
    conversation: {
      current: conversationUnlimited ? 0 : conversationCount,
      max: conversationUnlimited ? -1 : conversationMax,
      plan,
      canCreate: conversationUnlimited || conversationCount < conversationMax,
      percentage: percentage(conversationUnlimited ? 0 : conversationCount, conversationUnlimited ? -1 : conversationMax),
      ...(conversationUnlimited ? {} : { resetDate: end.toISOString() }),
    },
    aiResponse: {
      current: aiUnlimited ? 0 : botMessages,
      max: aiUnlimited ? -1 : aiMax,
      plan,
      canSend: aiUnlimited || botMessages < aiMax,
      percentage: percentage(aiUnlimited ? 0 : botMessages, aiUnlimited ? -1 : aiMax),
      ...(aiUnlimited ? {} : { resetDate: end.toISOString() }),
    },
    lead: {
      current: leadUnlimited ? 0 : leadCount,
      max: leadUnlimited ? -1 : leadMax,
      plan,
      canCreate: leadUnlimited || leadCount < leadMax,
      percentage: percentage(leadUnlimited ? 0 : leadCount, leadUnlimited ? -1 : leadMax),
      ...(leadUnlimited ? {} : { resetDate: end.toISOString() }),
    },
    message: {
      current: allMessages,
      max: limits.maxMessagesPerConversation || -1,
      percentage: 0,
    },
    plan: {
      name: plan,
      billingPlan: state.billingPlan,
      effectivePlan: plan,
      hasAccess: state.hasAccess,
      status: state.status,
      limits,
    },
  };

  remember(userId, snapshot);
  return snapshot;
}
