type PlanKey = "FREE" | "STARTER" | "PROFESSIONAL" | "ENTERPRISE";

export type { PlanKey };

export type PlanConfig = {
  price: number;
  features: string[];
  stripePriceId?: string;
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
    stripePriceId: "",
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
    price: 29,
    features: ["Advanced AI", "Live Support", "Basic Reports"],
    stripePriceId: "",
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
    price: 79,
    features: ["Premium AI", "Priority Support", "Advanced Reports", "Custom Training"],
    stripePriceId: "",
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
    price: 199,
    features: ["Custom AI Model", "VIP Support", "API Access", "Custom Integration"],
    stripePriceId: "",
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
    isCustom: true,
    primaryCta: "Contact us",
    primaryHref: "/contact",
    secondaryCta: "Learn more",
    secondaryHref: "/features",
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
