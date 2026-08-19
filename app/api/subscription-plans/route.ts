import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { bearerAuth, routeError } from "@/lib/api-route";

/** Matches the homepage defaults when no plans are configured in the DB. */
const DEFAULT_PLANS = {
  FREE: {
    price: 0,
    features: ["1 Chatbot", "50 Conversations/month", "Basic AI"],
    stripePriceId: "",
    name: "Free",
    description: null,
    limits: { maxChatbots: 1, maxConversationsPerMonth: 50, maxMessagesPerConversation: 100, maxAiResponsesPerMonth: 200, maxLeadsPerMonth: 25 },
  },
  STARTER: {
    price: 29,
    features: ["Advanced AI", "Live Support", "Basic Reports"],
    stripePriceId: "",
    name: "Starter",
    description: null,
    limits: { maxChatbots: 3, maxConversationsPerMonth: 500, maxMessagesPerConversation: 500, maxAiResponsesPerMonth: 2000, maxLeadsPerMonth: 250 },
  },
  PROFESSIONAL: {
    price: 79,
    features: ["Premium AI", "Priority Support", "Advanced Reports", "Custom Training"],
    stripePriceId: "",
    name: "Professional",
    description: null,
    limits: { maxChatbots: 10, maxConversationsPerMonth: 2000, maxMessagesPerConversation: 1000, maxAiResponsesPerMonth: 10000, maxLeadsPerMonth: 1000 },
  },
  ENTERPRISE: {
    price: 199,
    features: ["Custom AI Model", "VIP Support", "API Access", "Custom Integration"],
    stripePriceId: "",
    name: "Enterprise",
    description: null,
    limits: { maxChatbots: -1, maxConversationsPerMonth: -1, maxMessagesPerConversation: -1, maxAiResponsesPerMonth: -1, maxLeadsPerMonth: -1 },
  },
};

// GET - Fetch subscription plans (authenticated users can access)
export async function GET(request: NextRequest) {
  try {
    const auth = bearerAuth(request);
    if (auth instanceof NextResponse) return auth;

    const settings = await prisma.siteSettings.findFirst();

    const dbPlans = (settings?.subscriptionPlans as Record<string, any>) || {};
    const merged = { ...DEFAULT_PLANS, ...dbPlans };
    merged.FREE = { ...DEFAULT_PLANS.FREE, ...(dbPlans.FREE || {}), limits: { ...DEFAULT_PLANS.FREE.limits, ...(dbPlans.FREE?.limits || {}) } };

    return NextResponse.json({
      subscriptionPlans: merged,
    });
  } catch (error) {
    return routeError("Error fetching subscription plans:", error);
  }
}
