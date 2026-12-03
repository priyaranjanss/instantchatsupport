import Link from "next/link";
import { Button } from "@/components/ui/button";
import { CtaBand, FaqList, PageIntro, Section, SiteFrame } from "@/components/site/blocks";
import { getPublicPlans, getPublicSite } from "@/lib/public-data.server";
import { formatLimit, formatPrice } from "@/lib/pricing-utils";
import { faqJsonLd, pageMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/site/json-ld";
import CostCalculator from "@/components/site/cost-calculator";
import { COMPETITORS, PRICE_CHECK } from "@/lib/alternative-pages";
import { siteContact } from "@/lib/site-contact";

export const revalidate = 300;
export const metadata = pageMetadata({
  path: "/chatbot-cost-in-india",
  absoluteTitle: true,
  title: "Chatbot Cost in India (2026): Prices and a Calculator",
  description:
    "What a chatbot costs in India per month: a free plan and rupee prices, plus dated prices for Tidio, Intercom, Freshchat, Crisp, Wati, and others.",
});

const COST_FAQ = [
  {
    question: "How much does a chatbot cost in India per month?",
    answer:
      "A hosted AI chatbot subscription usually costs from nothing (free plans) to a few thousand rupees a month for a small business. Global tools list roughly $20 to $150 a month for entry and mid plans, often with AI usage charged on top. A custom-built chatbot from an agency is a one-time project, often quoted from tens of thousands to several lakh rupees, plus monthly hosting and AI costs.",
  },
  {
    question: "Is a chatbot free or paid?",
    answer:
      "Both exist. Many tools, including this one, have a free plan with low monthly limits, which is enough to test with real visitors. Paid plans raise the number of conversations, chatbots, and AI replies.",
  },
  {
    question: "How much does it cost to add a chatbot to a website?",
    answer:
      "With a hosted tool, adding it costs nothing beyond the plan: you paste one script tag or install a plugin. The real cost is the monthly plan and the time to add your content. With a custom build, budget for development, hosting, and ongoing AI API charges.",
  },
  {
    question: "Should I build a chatbot or subscribe to one?",
    answer:
      "Subscribe if you need a website chatbot for customer questions: it is cheaper, and you are live the same day. Build only if you need deep integration with internal systems that no hosted tool supports, and budget for maintenance.",
  },
];

const HIDDEN_COSTS = [
  {
    title: "Foreign-currency charges",
    body: "USD plans are charged to an Indian card as an international transaction. Most banks add a forex markup, and the rupee price changes with the exchange rate every month.",
  },
  {
    title: "GST and input tax credit",
    body: "A foreign vendor's invoice usually has no Indian GSTIN on it, so a GST-registered business may not be able to claim input tax credit the normal way. Ask for an invoice format your accountant can use.",
  },
  {
    title: "AI usage billed separately",
    body: "Several tools price the chat seat and the AI separately: per resolution, per message credit, or through your own OpenAI key. Estimate your monthly conversations before comparing plan prices.",
  },
  {
    title: "Seats vs. conversations",
    body: "Per-seat pricing gets expensive as your team grows. Per-conversation limits cost more as traffic grows. Pick the model that matches the one you expect to grow faster.",
  },
  {
    title: "Human handoff on the entry plan",
    body: "Check that the cheapest plan lets a person take over a chat. On some tools, live takeover, tickets, or lead export start only on higher tiers.",
  },
  {
    title: "Payment methods",
    body: "Some international vendors only take cards. If your team pays by UPI or netbanking, check that the vendor accepts it before you commit.",
  },
];

export default async function ChatbotPricingIndiaPage() {
  const [site, plans] = await Promise.all([getPublicSite(), getPublicPlans()]);
  const paid = plans.filter((plan) => plan.price > 0 && !plan.isCustom);

  return (
    <SiteFrame>
      <JsonLd data={faqJsonLd(COST_FAQ)} />
      <PageIntro
        breadcrumbs={[
          { name: "Home", path: "/" },
          { name: "Pricing", path: "/pricing" },
          { name: "Chatbot cost in India", path: "/chatbot-cost-in-india" },
        ]}
        eyebrow="Pricing guide"
        title={
          <>
            How much does a chatbot cost <span className="text-gradient">in India?</span>
          </>
        }
        description={`Most website chatbot tools list prices in US dollars. This guide copies what each vendor publishes, in their currency. Tidio, Intercom, Freshchat, Crisp, and Wati were re-read on ${PRICE_CHECK.recent}. Older rows say so.`}
        actions={
          <>
            <Button asChild size="lg">
              <Link href="/register">Start free</Link>
            </Button>
            <Button asChild size="lg" variant="outline-dark">
              <Link href="/pricing">Our plans</Link>
            </Button>
          </>
        }
      />

      <Section eyebrow="Short answer" title="Typical price ranges">
        <div className="max-w-3xl space-y-4 text-base leading-7 text-muted-foreground">
          <p>
            <strong className="text-foreground">Hosted AI chatbot tools (subscription):</strong> most global tools list entry
            plans of roughly $20–$45 a month, and mid-tier plans of roughly $85–$150 a month, before AI usage charges. The
            prices are in USD, and you pay forex charges and exchange-rate swings on top.
          </p>
          <p>
            <strong className="text-foreground">Custom-built chatbots (agency project):</strong> a one-off build, usually
            quoted from tens of thousands to several lakh rupees. Hosting, AI usage, and maintenance are billed on top.
          </p>
          <p>
            <strong className="text-foreground">Instant Chat Support:</strong> a free plan, then{" "}
            {paid.map((plan, index) => (
              <span key={plan.id}>
                {plan.name} at ₹{formatPrice(plan.price)}/month
                {index < paid.length - 1 ? ", " : ""}
              </span>
            ))}
            . You pay that rupee price through Razorpay. AI replies count against the plan limits. There is no per-resolution fee.
          </p>
        </div>
      </Section>

      <Section
        id="calculator"
        eyebrow="Calculator"
        title="Chatbot cost calculator"
        description="Compare what answering website chats by hand costs your business with an AI-first plan. Change the numbers to match your team."
      >
        <CostCalculator
          plans={plans
            .filter((plan) => !plan.isCustom)
            .map((plan) => ({ name: plan.name, price: plan.price, conversations: plan.limits?.maxConversationsPerMonth ?? null }))}
        />
      </Section>

      <Section
        tone="muted"
        eyebrow="Compared"
        title="Listed prices of popular AI chatbot tools"
        description="Each row links to the vendor's pricing page. Prices exclude tax unless that page says otherwise. Vendors change them, so open the source before you buy."
      >
        <div className="overflow-x-auto rounded-lg border border-border bg-white">
          <table className="w-full min-w-[980px] text-left text-sm">
            <thead>
              <tr className="border-b border-border">
                <th scope="col" className="px-5 py-4 font-semibold">Tool</th>
                <th scope="col" className="px-5 py-4 font-semibold">Billed in</th>
                <th scope="col" className="px-5 py-4 font-semibold">Free option</th>
                <th scope="col" className="px-5 py-4 font-semibold">Listed plans</th>
                <th scope="col" className="px-5 py-4 font-semibold">Worth knowing</th>
                <th scope="col" className="px-5 py-4 font-semibold">Checked</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              <tr className="bg-blue-50/50">
                <th scope="row" className="px-5 py-3.5 font-semibold">Instant Chat Support</th>
                <td className="px-5 py-3.5">INR</td>
                <td className="px-5 py-3.5">Yes, 1 chatbot</td>
                <td className="px-5 py-3.5">
                  {paid.map((plan) => `${plan.name} ₹${formatPrice(plan.price)}/month`).join("; ")}
                </td>
                <td className="px-5 py-3.5">You pay the listed rupee price. A GSTIN invoice splits GST out of it. AI replies sit inside the plan limits.</td>
                <td className="px-5 py-3.5 text-muted-foreground">{PRICE_CHECK.recent}</td>
              </tr>
              {COMPETITORS.map((tool) => (
                <tr key={tool.name}>
                  <th scope="row" className="px-5 py-3.5 font-medium">
                    <a href={tool.source} target="_blank" rel="noopener noreferrer nofollow" className="hover:underline">
                      {tool.name}
                    </a>
                  </th>
                  <td className="px-5 py-3.5">{tool.currency}</td>
                  <td className="px-5 py-3.5">{tool.free}</td>
                  <td className="px-5 py-3.5">{tool.entry}</td>
                  <td className="px-5 py-3.5 text-muted-foreground">{tool.note}</td>
                  <td className="px-5 py-3.5 text-muted-foreground">{tool.checked}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section eyebrow="Before you buy" title="Costs that don't show up in the plan price">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {HIDDEN_COSTS.map((item) => (
            <div key={item.title} className="rounded-lg border border-border bg-white p-6">
              <h3 className="text-base font-semibold">{item.title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{item.body}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section tone="muted" eyebrow="Our limits" title="What each Instant Chat Support plan includes">
        <div className="overflow-x-auto rounded-lg border border-border bg-white">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-border">
                <th scope="col" className="px-5 py-4 font-medium text-muted-foreground">Plan</th>
                <th scope="col" className="px-5 py-4 font-semibold">Price</th>
                <th scope="col" className="px-5 py-4 font-semibold">Chatbots</th>
                <th scope="col" className="px-5 py-4 font-semibold">Conversations / month</th>
                <th scope="col" className="px-5 py-4 font-semibold">AI responses / month</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {plans.map((plan) => (
                <tr key={plan.id}>
                  <th scope="row" className="px-5 py-3.5 font-semibold">{plan.name}</th>
                  <td className="px-5 py-3.5 tabular-nums">{plan.price === 0 ? "Free" : `₹${formatPrice(plan.price)}/month`}</td>
                  <td className="px-5 py-3.5 tabular-nums">{formatLimit(plan.limits?.maxChatbots) ?? "—"}</td>
                  <td className="px-5 py-3.5 tabular-nums">{formatLimit(plan.limits?.maxConversationsPerMonth) ?? "—"}</td>
                  <td className="px-5 py-3.5 tabular-nums">{formatLimit(plan.limits?.maxAiResponsesPerMonth) ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          Every limit is on the{" "}
          <Link href="/pricing" className="text-blue-600 hover:underline">
            pricing page
          </Link>
          . Page-by-page comparisons:{" "}
          <Link href="/alternatives" className="text-blue-600 hover:underline">
            Tidio, Intercom, Freshchat, Wati, and Crisp
          </Link>
          .
        </p>
      </Section>

      <Section>
        <FaqList email={siteContact.email} items={COST_FAQ} title="Chatbot cost questions" />
      </Section>

      <CtaBand trialDays={site.trialDays} trialEnabled={site.trialEnabled} />
    </SiteFrame>
  );
}
