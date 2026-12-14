import Link from "next/link";
import { LandingPage, pickLinks, type LandingContent } from "@/components/site/landing";
import { ALTERNATIVES } from "@/lib/alternative-pages";
import { getPublicPlans } from "@/lib/public-data.server";
import { formatPrice } from "@/lib/pricing-utils";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 300;
export const metadata = pageMetadata({
  path: "/alternatives",
  absoluteTitle: true,
  title: "Chatbot Alternatives for Businesses in India",
  description:
    "Fair comparisons of Tidio, Intercom, Freshchat, Zoho SalesIQ, Wati, and Crisp for Indian small businesses. Prices are dated, linked, and shown in the vendor's currency.",
});

const content: LandingContent = {
  path: "/alternatives",
  breadcrumb: "Alternatives",
  eyebrow: "Comparisons",
  title: "Chatbot alternatives for businesses in India",
  description: `Tidio, Intercom, Freshchat, Zoho SalesIQ, Crisp, and Wati are popular. Most bill in dollars, and some charge for AI on top of the plan or keep it for a higher tier. These pages say what each tool publishes, and where Instant Chat Support is a fit. Each page dates the prices it quotes.`,
  answer: {
    title: "How to read these comparisons",
    paragraphs: [
      "Each page names one product, links to its pricing page, and dates the prices. If a number looks wrong, the vendor has changed it. Trust their page.",
      "PRICE_SENTENCE",
      "If customers write on WhatsApp, this product is the wrong tool. Wati, Interakt, and Gallabox are covered on the WhatsApp page, which says plainly that Instant Chat Support does not offer WhatsApp.",
    ],
  },
  cards: {
    eyebrow: "One page each",
    title: "Choose the tool you are comparing",
    items: ALTERNATIVES.map((page) => ({
      title: page.name,
      body: page.description,
    })),
  },
  faq: {
    title: "Choosing a tool",
    items: [
      {
        question: "Which alternative is the cheapest in India?",
        answer:
          "A free plan is the cheapest way to test. Ours includes AI replies. Tidio's free AI allowance does not renew. Crisp's free plan has no AI credits. Freshchat's free plan has no Freddy. Intercom has no free plan. Paid prices change, so read the dated table on each page.",
      },
      {
        question: "Do you integrate with these products?",
        answer: "No. These pages are comparisons, not connectors. There is no import from Tidio, Intercom, Freshchat, Wati, or Crisp.",
      },
    ],
  },
  related: pickLinks("/chatbot-cost-in-india", "/pricing", "/woocommerce-chatbot", "/features"),
};

export default async function AlternativesIndexPage() {
  const plans = await getPublicPlans();
  const paid = plans.filter((plan) => plan.price > 0 && !plan.isCustom);
  const sentence = `Instant Chat Support is a website chatbot. It answers from your pages and documents, a person can take over, and plans are in rupees: free, then ${paid
    .map((plan) => `₹${formatPrice(plan.price)}`)
    .join(", ")} a month. It does not offer WhatsApp, and there is no model picker.`;
  return (
    <LandingPage
      content={{
        ...content,
        answer: content.answer
          ? { ...content.answer, paragraphs: content.answer.paragraphs.map((paragraph) => (paragraph === "PRICE_SENTENCE" ? sentence : paragraph)) }
          : undefined,
        extra: (
          <section className="bg-canvas py-16">
            <div className="site-container">
              <h2 className="text-2xl font-semibold tracking-tight">Open a comparison</h2>
              <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                {ALTERNATIVES.map((page) => (
                  <li key={page.slug}>
                    <Link href={`/alternatives/${page.slug}`} className="block rounded-lg border border-border bg-white p-5 hover:border-blue-200">
                      <span className="text-base font-semibold">{page.keyword}</span>
                      <span className="mt-1 block text-sm leading-6 text-muted-foreground">{page.headline}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        ),
      }}
    />
  );
}
