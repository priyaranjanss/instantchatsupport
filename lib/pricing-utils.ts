export type BillingCycle = "monthly" | "yearly";

export const YEARLY_DISCOUNT_PERCENT = 20;

export type PlanLimits = {
  maxChatbots?: number;
  maxConversationsPerMonth?: number;
  maxMessagesPerConversation?: number;
  maxAiResponsesPerMonth?: number;
  maxLeadsPerMonth?: number;
};

export type PricingPlanConfig = {
  id: string;
  name: string;
  price: number;
  description: string | null;
  limits?: PlanLimits | null;
  features: string[];
  popular?: boolean;
  badge?: string | null;
  isCustom?: boolean;
  primaryCta: string;
  primaryHref: string;
  secondaryCta?: string;
  secondaryHref?: string;
};

export function formatLimit(value: number | undefined | null): string | null {
  if (value === null || value === undefined) return null;
  if (value === -1) return "Unlimited";
  return value.toLocaleString("en-US");
}

export function buildPlanFeatures(
  plan: Pick<PricingPlanConfig, "limits" | "features" | "price">,
  trialEnabled: boolean,
  trialDays: number
): string[] {
  const allFeatures: string[] = [];

  if (plan.limits) {
    const { limits } = plan;
    // Only a count of exactly 1 is singular; "Unlimited" and every other count take the plural.
    const noun = (text: string, singular: string) => `${text} ${singular}${text === "1" ? "" : "s"}`;
    const chatbotText = formatLimit(limits.maxChatbots);
    if (chatbotText) allFeatures.push(noun(chatbotText, "Chatbot"));
    const convText = formatLimit(limits.maxConversationsPerMonth);
    if (convText) allFeatures.push(`${noun(convText, "Conversation")}/month`);
    const msgText = formatLimit(limits.maxMessagesPerConversation);
    if (msgText) allFeatures.push(`${noun(msgText, "Message")}/conversation`);
    const aiText = formatLimit(limits.maxAiResponsesPerMonth);
    if (aiText) allFeatures.push(`${noun(aiText, "AI Response")}/month`);
    const leadText = formatLimit(limits.maxLeadsPerMonth);
    if (leadText) allFeatures.push(`${noun(leadText, "Lead")}/month`);
  }

  const limitPatterns = [/chatbot/i, /conversation/i, /message/i, /ai response/i, /lead/i];
  plan.features.forEach((feature) => {
    const isLimitFeature = limitPatterns.some((pattern) => pattern.test(feature));
    if (!isLimitFeature) allFeatures.push(feature);
  });

  if (plan.price > 0) {
    allFeatures.push(trialEnabled ? `${trialDays}-day free trial` : "Instant access");
  }

  return allFeatures;
}

export function getDisplayPrice(monthlyPrice: number, cycle: BillingCycle) {
  if (cycle === "monthly") {
    return { price: monthlyPrice, original: null as number | null };
  }

  const discounted = monthlyPrice * (1 - YEARLY_DISCOUNT_PERCENT / 100);
  return { price: discounted, original: monthlyPrice };
}

export function formatPrice(amount: number) {
  const formatted = amount.toLocaleString("en-IN");
  return amount % 1 === 0 ? formatted : amount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
