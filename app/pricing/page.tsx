import { CtaBand, FaqList, PageIntro, PricingGrid, Section, SiteFrame } from "@/components/site/blocks";
import { getPublicPlans, getPublicSite } from "@/lib/public-data.server";
import { formatLimit, formatPrice } from "@/lib/pricing-utils";
import { siteContact } from "@/lib/site-contact";
import Link from "next/link";
import { JsonLd } from "@/components/site/json-ld";
import { billingFaq } from "@/lib/faq-content";
import { faqJsonLd, pageMetadata, softwareApplicationJsonLd } from "@/lib/seo";

export const revalidate = 300;

export async function generateMetadata() {
  const plans = await getPublicPlans();
  const paid = plans.filter((plan) => plan.price > 0 && !plan.isCustom).map((plan) => `₹${formatPrice(plan.price)}`);
  return pageMetadata({
    path: "/pricing",
    title: "Chatbot Price in India",
    description: `Chatbot price in India: a free plan, then ${paid.join(", ")} a month. You pay the rupee price shown. A GSTIN invoice splits GST out of that amount.`,
  });
}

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
      <JsonLd data={[softwareApplicationJsonLd(plans), faqJsonLd(billingFaq)]} />
      <PageIntro
        breadcrumbs={[
          { name: "Home", path: "/" },
          { name: "Pricing", path: "/pricing" },
        ]}
        eyebrow="Pricing"
        title="Chatbot price in India"
        description={
          site.trialEnabled
            ? `A free plan, then flat monthly prices in rupees. Paid plans include a ${site.trialDays}-day trial. No card to start.`
            : "A free plan, then flat monthly prices in rupees. Upgrade or cancel from settings."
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
        <FaqList email={siteContact.email} items={billingFaq} title="Billing questions" />
        <p className="mt-10 text-sm text-muted-foreground">
          Comparing tools? See{" "}
          <Link href="/chatbot-cost-in-india" className="text-blue-600 hover:underline">
            chatbot cost in India
          </Link>{" "}
          or the{" "}
          <Link href="/alternatives" className="text-blue-600 hover:underline">
            Tidio, Intercom, Freshchat, Zoho SalesIQ, Wati, and Crisp pages
          </Link>
          . Competitor prices are dated and linked.
        </p>
      </Section>

      <CtaBand trialDays={site.trialDays} trialEnabled={site.trialEnabled} />
    </SiteFrame>
  );
}
