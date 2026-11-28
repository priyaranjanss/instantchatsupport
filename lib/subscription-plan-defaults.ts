type PlanKey = "FREE" | "STARTER" | "PROFESSIONAL" | "ENTERPRISE";

export type { PlanKey };

export type PlanConfig = {
  price: number;
  features: string[];
  name?: string;
  description?: string;
  limits?: {
    maxChatbots?: number;
    maxConversationsPerMonth?: number;
    maxMessagesPerConversation?: number;
    maxAiResponsesPerMonth?: number;
    maxLeadsPerMonth?: number;
  };
  // Display-only fields
  popular?: boolean;
  badge?: string | null;
  isCustom?: boolean;
  primaryCta?: string;
  primaryHref?: string;
  secondaryCta?: string;
  secondaryHref?: string;
};

export type SubscriptionPlansConfig = Record<PlanKey, PlanConfig>;

export const DEFAULT_SUBSCRIPTION_PLANS: SubscriptionPlansConfig = {
  FREE: {
    price: 0,
    features: ["1 Chatbot", "50 Conversations/month", "Basic AI"],
    name: "Free",
    description: "Get started with basic features",
    limits: {
      maxChatbots: 1,
      maxConversationsPerMonth: 50,
      maxMessagesPerConversation: 100,
      maxAiResponsesPerMonth: 200,
      maxLeadsPerMonth: 25,
    },
    popular: false,
    badge: null,
    isCustom: false,
    primaryCta: "Get Started",
    primaryHref: "/register",
    secondaryCta: "Learn more",
    secondaryHref: "/features",
  },
  STARTER: {
    price: 599,
    features: ["Advanced AI", "Live Support", "Basic Reports"],
    name: "Starter",
    description: "Great for small businesses",
    limits: {
      maxChatbots: 3,
      maxConversationsPerMonth: 500,
      maxMessagesPerConversation: 500,
      maxAiResponsesPerMonth: 2000,
      maxLeadsPerMonth: 250,
    },
    popular: false,
    badge: null,
    isCustom: false,
    primaryCta: "Get Started",
    primaryHref: "/register",
    secondaryCta: "Try it free",
    secondaryHref: "/register",
  },
  PROFESSIONAL: {
    price: 2999,
    features: ["Premium AI", "Priority Support", "Advanced Reports", "Custom Training"],
    name: "Professional",
    description: "For growing teams",
    limits: {
      maxChatbots: 10,
      maxConversationsPerMonth: 2000,
      maxMessagesPerConversation: 1000,
      maxAiResponsesPerMonth: 10000,
      maxLeadsPerMonth: 1000,
    },
    popular: true,
    badge: "Most Popular",
    isCustom: false,
    primaryCta: "Get Started",
    primaryHref: "/register",
    secondaryCta: "Try it free",
    secondaryHref: "/register",
  },
  ENTERPRISE: {
    price: 6999,
    features: ["Custom model on request", "VIP Support", "API access on request", "Custom integration on request"],
    name: "Enterprise",
    description: "For large organizations",
    limits: {
      maxChatbots: -1,
      maxConversationsPerMonth: -1,
      maxMessagesPerConversation: -1,
      maxAiResponsesPerMonth: -1,
      maxLeadsPerMonth: -1,
    },
    popular: false,
    badge: null,
    // Enterprise is a fixed monthly price like the other paid plans (decision 15 Nov 2026), not a sales-only plan.
    isCustom: false,
    primaryCta: "Get Started",
    primaryHref: "/register",
    secondaryCta: "Try it free",
    secondaryHref: "/register",
  },
};

export function mergeSubscriptionPlans(raw: unknown): SubscriptionPlansConfig {
  const source = raw as Partial<SubscriptionPlansConfig> | null | undefined;
  return (["FREE", "STARTER", "PROFESSIONAL", "ENTERPRISE"] as const).reduce((acc, key) => {
    acc[key] = {
      ...DEFAULT_SUBSCRIPTION_PLANS[key],
      ...source?.[key],
      limits: {
        ...DEFAULT_SUBSCRIPTION_PLANS[key].limits,
        ...source?.[key]?.limits,
      },
    };
    return acc;
  }, {} as SubscriptionPlansConfig);
}
