import { CtaBand, FaqList, PageIntro, PricingGrid, Section, SiteFrame } from "@/components/site/blocks";
import { getPublicPlans, getPublicSite } from "@/lib/public-data.server";
import { formatLimit, formatPrice } from "@/lib/pricing-utils";
import { siteContact } from "@/lib/site-contact";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Pricing · Instant Chat Support",
  description: "Free, Starter, Professional, and Enterprise plans for AI customer support. Paid plans are billed monthly in INR.",
};

const LIMIT_ROWS = [
  { key: "maxChatbots", label: "Chatbots" },
  { key: "maxConversationsPerMonth", label: "Conversations / month" },
  { key: "maxMessagesPerConversation", label: "Messages / conversation" },
  { key: "maxAiResponsesPerMonth", label: "AI responses / month" },
  { key: "maxLeadsPerMonth", label: "Leads / month" },
] as const;

export default async function PricingPage() {
  const [site, plans] = await Promise.all([getPublicSite(), getPublicPlans()]);

  return (
    <SiteFrame>
      <PageIntro
        eyebrow="Pricing"
        title="Plans that grow with your support volume"
        description={
          site.trialEnabled
            ? `Every paid plan starts with a ${site.trialDays}-day free trial. Billed monthly in INR, cancel any time.`
            : "Billed monthly in INR. Upgrade, downgrade or cancel any time from your settings."
        }
      />

      <div className="site-container py-16">
        <h2 className="sr-only">Plans</h2>
        <PricingGrid site={site} />
      </div>

      <Section tone="muted" eyebrow="Compare" title="Plan limits side by side">
        <div className="overflow-x-auto rounded-lg border border-border bg-white">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="sticky left-0 z-10 bg-white px-5 py-4 font-medium text-muted-foreground shadow-[4px_0_8px_-6px_rgba(15,23,42,0.35)]">
                  Limit
                </th>
                {plans.map((plan) => (
                  <th key={plan.id} className="px-5 py-4">
                    <p className="font-semibold">{plan.name}</p>
                    <p className="mt-0.5 text-xs font-normal text-muted-foreground">
                      {plan.price === 0 ? "Free" : `₹${formatPrice(plan.price)} / month`}
                    </p>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {LIMIT_ROWS.map((row) => (
                <tr key={row.key}>
                  <td className="sticky left-0 z-10 bg-white px-5 py-3.5 text-muted-foreground shadow-[4px_0_8px_-6px_rgba(15,23,42,0.35)]">
                    {row.label}
                  </td>
                  {plans.map((plan) => (
                    <td key={plan.id} className="px-5 py-3.5 font-medium tabular-nums">
                      {formatLimit(plan.limits?.[row.key]) ?? "—"}
                    </td>
                  ))}
                </tr>
              ))}
              <tr>
                <td className="sticky left-0 z-10 bg-white px-5 py-3.5 text-muted-foreground shadow-[4px_0_8px_-6px_rgba(15,23,42,0.35)]">
                  Included
                </td>
                {plans.map((plan) => (
                  <td key={plan.id} className="px-5 py-3.5 align-top text-sm">
                    {plan.features.length ? plan.features.join(", ") : "—"}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </Section>

      <Section>
        <FaqList email={siteContact.email} />
      </Section>

      <CtaBand trialDays={site.trialDays} trialEnabled={site.trialEnabled} />
    </SiteFrame>
  );
}
