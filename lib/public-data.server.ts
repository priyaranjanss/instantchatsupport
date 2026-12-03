import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCachedSiteSettings } from "@/lib/site-settings.server";
import { getServerPlanCatalog } from "@/lib/plan-pricing";
import { cleanPlanFeatures, DEFAULT_SUBSCRIPTION_PLANS, type PlanKey } from "@/lib/subscription-plan-defaults";
import type { PricingPlanConfig } from "@/lib/pricing-utils";

/*
 * Real data for the public site. Everything here comes from the database:
 * live platform totals, the plan catalog that checkout charges, and the
 * contact details configured by the super admin.
 */

export type PublicStats = {
  chatbots: number;
  conversations: number;
  messages: number;
  knowledgeSources: number;
  leads: number;
  workspaces: number;
};

export const getPublicStats = unstable_cache(
  async (): Promise<PublicStats | null> => {
    try {
      const [chatbots, conversations, messages, knowledgeSources, leads, workspaces] = await Promise.all([
        prisma.chatbot.count({ where: { isActive: true } }),
        prisma.conversation.count(),
        prisma.message.count(),
        prisma.knowledgeBase.count({ where: { isActive: true } }),
        prisma.lead.count(),
        prisma.user.count({ where: { role: "ADMIN" } }),
      ]);
      return { chatbots, conversations, messages, knowledgeSources, leads, workspaces };
    } catch (error) {
      console.error("Public stats unavailable:", error);
      return null;
    }
  },
  ["public-stats"],
  { revalidate: 600 }
);

const PLAN_ORDER: PlanKey[] = ["FREE", "STARTER", "PROFESSIONAL", "ENTERPRISE"];

const getCachedPlanCatalog = unstable_cache(
  async () => getServerPlanCatalog(),
  ["public-plan-catalog"],
  { revalidate: 300 }
);

export async function getPublicPlans(): Promise<PricingPlanConfig[]> {
  let catalog = DEFAULT_SUBSCRIPTION_PLANS;
  try {
    catalog = await getCachedPlanCatalog();
  } catch (error) {
    console.error("Plan catalog unavailable:", error);
  }
  return PLAN_ORDER.map((key) => {
    const plan = catalog[key];
    return {
      id: key,
      name: plan.name || key,
      price: plan.price,
      description: plan.description || null,
      limits: plan.limits || null,
      features: cleanPlanFeatures(
        (plan.features || []).map((feature) => {
          if (feature === "Custom AI Model") return "Custom model on request";
          if (feature === "API Access") return "API access on request";
          return feature;
        }),
        key
      ),
      popular: plan.popular || false,
      badge: plan.badge || null,
      isCustom: plan.isCustom || false,
      primaryCta: plan.primaryCta || "Get started",
      primaryHref: plan.primaryHref || "/register",
      secondaryCta: plan.secondaryCta,
      secondaryHref: plan.secondaryHref,
    };
  });
}

export async function getPublicSite() {
  const settings = await getCachedSiteSettings();
  return {
    contactEmail: settings.contactEmail,
    contactPhone: settings.contactPhone,
    contactAddress: settings.contactAddress,
    contactWebsite: settings.contactWebsite,
    copyright: settings.copyright,
    logoUrl: settings.logoUrl,
    description: settings.siteDescription,
    socialMedia: settings.socialMedia ?? null,
    trialEnabled: settings.trialEnabled ?? true,
    trialDays: settings.trialDays ?? 14,
    homepage: settings.homepageContent ?? null,
  };
}

export type PublicSite = Awaited<ReturnType<typeof getPublicSite>>;

/** Compact number for marketing copy: 1,284 → "1.3K". */
export function compactNumber(value: number) {
  return new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(value);
}
