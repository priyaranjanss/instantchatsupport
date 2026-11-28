import Link from "next/link";
import { Button } from "@/components/ui/button";
import { CtaBand, FaqList, PageIntro, Section, SiteFrame } from "@/components/site/blocks";
import { getPublicPlans, getPublicSite } from "@/lib/public-data.server";
import { formatLimit, formatPrice } from "@/lib/pricing-utils";
import { faqJsonLd, pageMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/site/json-ld";
import CostCalculator from "@/components/site/cost-calculator";
import { siteContact } from "@/lib/site-contact";

export const revalidate = 300;
export const metadata = pageMetadata({
  path: "/chatbot-cost-in-india",
  absoluteTitle: true,
  title: "Chatbot Cost in India (2026): Monthly Prices + Calculator",
  description:
    "How much a chatbot costs in India per month: build vs. subscribe, listed prices for Tidio, Chatbase, Intercom, Crisp, Wati and others in ₹ and $, hidden costs, and a free calculator.",
});

/** Last date the listed competitor prices were checked against each vendor's own pricing page. */
const CHECKED_ON = "28 November 2026";

const COMPETITORS = [
  {
    name: "Tidio",
    currency: "USD",
    free: "Yes, with 50 human-handled conversations and a one-time allowance of 50 AI conversations",
    entry: "Starter $33/month; Growth from $63; Plus from $300",
    note: "The free plan's AI allowance does not renew monthly.",
    source: "https://www.tidio.com/pricing/",
  },
  {
    name: "Chatbase",
    currency: "USD",
    free: "No free plan; 7-day trial",
    entry: "Hobby $22–32/month; Basic $84–120; Business $280–400 (lower figure with annual billing)",
    note: "Has no free plan.",
    source: "https://www.chatbase.co/pricing",
  },
  {
    name: "Intercom (Fin)",
    currency: "USD",
    free: "No free plan; 14-day trial",
    entry: "Essential $19/seat/month; Advanced $85; Expert $132",
    note: "The Fin AI agent is charged on top: $0.99 per resolved conversation.",
    source: "https://www.intercom.com/pricing",
  },
  {
    name: "Crisp",
    currency: "USD",
    free: "Yes, 2 seats with no AI",
    entry: "Mini $45/month; Essentials $95; Plus $295",
    note: "AI features start on paid plans.",
    source: "https://crisp.chat/en/pricing/",
  },
  {
    name: "Botpress",
    currency: "USD",
    free: "Yes, about 100 conversations",
    entry: "Plus $150/month; Team $750",
    note: "A developer-oriented bot builder.",
    source: "https://botpress.com/pricing",
  },
  {
    name: "SiteGPT",
    currency: "USD",
    free: "No free plan",
    entry: "$39–259/month on annual billing",
    note: "WhatsApp is a paid add-on.",
    source: "https://sitegpt.ai/pricing",
  },
  {
    name: "CustomGPT",
    currency: "USD",
    free: "No free plan; 7-day trial with a card",
    entry: "$99/month; $499/month",
    note: "Trial needs a card.",
    source: "https://customgpt.ai/pricing/",
  },
  {
    name: "Wati",
    currency: "INR",
    free: "Trial only",
    entry: "Growth ₹2,699/month; Pro ₹5,799; Business ₹16,799 (billed quarterly)",
    note: "WhatsApp-first. Human handoff starts on Pro, and WhatsApp conversation charges are extra.",
    source: "https://www.wati.io/pricing/",
  },
];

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
        description={`Most website chatbot tools are priced in US dollars, charge for AI on top of the plan, and send invoices without an Indian GSTIN. This guide lists what each tool publishes, in its own currency, as checked on ${CHECKED_ON}, and the costs to check before you choose.`}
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
            . Prices are in rupees, include GST, and come with an Indian GST invoice. AI usage is included in each plan&apos;s limits.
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
        description={`Taken from each vendor's own pricing page on ${CHECKED_ON}. Prices are shown in the vendor's currency and exclude taxes unless the vendor says otherwise. Vendors change prices often, so follow the source link before you buy.`}
      >
        <div className="overflow-x-auto rounded-lg border border-border bg-white">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead>
              <tr className="border-b border-border">
                <th scope="col" className="px-5 py-4 font-semibold">Tool</th>
                <th scope="col" className="px-5 py-4 font-semibold">Billed in</th>
                <th scope="col" className="px-5 py-4 font-semibold">Free option</th>
                <th scope="col" className="px-5 py-4 font-semibold">Listed plans</th>
                <th scope="col" className="px-5 py-4 font-semibold">Worth knowing</th>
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
                <td className="px-5 py-3.5">GST included, GST invoice, Razorpay checkout. AI usage included in plan limits.</td>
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
          Every limit, side by side, is on the{" "}
          <Link href="/pricing" className="text-blue-600 hover:underline">
            pricing page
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
