import { LandingPage, pickLinks, type LandingContent } from "@/components/site/landing";
import { getPublicPlans } from "@/lib/public-data.server";
import { formatPrice } from "@/lib/pricing-utils";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 300;
export const metadata = pageMetadata({
  path: "/woocommerce-chatbot",
  absoluteTitle: true,
  title: "WooCommerce Chatbot for Stores in India",
  description:
    "Add an AI chatbot to a WooCommerce store with the WordPress plugin, or to Shopify with one script. It answers from the pages and PDFs you add.",
});

const content: LandingContent = {
  path: "/woocommerce-chatbot",
  breadcrumb: "WooCommerce and Shopify",
  eyebrow: "Online stores",
  title: "A WooCommerce chatbot for stores in India",
    description:
    "Shoppers ask about delivery, size, returns and \"where is my order\". The assistant answers from your pages, finds products, and shows a shopper their own order once they confirm who they are. On WooCommerce you install the WordPress plugin. On Shopify you paste one script.",
  answer: {
    title: "What a store chatbot can honestly do",
    paragraphs: [
      "WooCommerce runs on WordPress, so the same plugin adds the chat widget to the store. Train it on your shipping page, return policy, and product descriptions.",
      "Shopify does not have an app in the Shopify App Store. Paste the script from your dashboard into theme.liquid, just above the closing body tag.",
      "PRICE_SENTENCE",
    ],
  },
  cards: {
    eyebrow: "For a store",
    title: "Use it for the questions you already answer",
    items: [
      { title: "Delivery and returns", body: "Put the policy in the knowledge base. The bot repeats that policy, not a guessed courier status." },
      { title: "Product questions", body: "Import a product page by URL, or upload a catalogue PDF." },
      { title: "Order status in the chat", body: "On WooCommerce, a shopper gives the order number or checkout email, plus the last 4 digits of their phone or their delivery PIN, and sees their order." },
      { title: "A person can join", body: "Shoppers tap \"Talk to a person\" or type it in Hinglish. Your phone rings until someone replies." },
      { title: "WooCommerce install", body: "Plugins → Add New → Upload Plugin. The ZIP already has your chatbot ID." },
      { title: "Shopify install", body: "Paste the script above </body> in theme.liquid. That is the whole integration." },
    ],
  },
  steps: {
    title: "Add it to a WooCommerce store",
    items: [
      { title: "Create the chatbot", body: "Start on the free plan. One chatbot is enough for one store." },
      { title: "Add store pages", body: "Shipping, returns, size chart, and the products people ask about." },
      { title: "Upload the plugin", body: "Download it from Integrations in the dashboard and activate it in WordPress." },
      { title: "Watch the inbox", body: "Reply yourself when a shopper needs a person." },
    ],
  },
  faq: {
    title: "Store questions",
    items: [
      {
        question: "Will it work with Elementor or a WooCommerce theme?",
        answer: "Yes. The plugin adds the widget in the footer, so the theme and page builder do not matter.",
      },
      {
        question: "How do I add it to Shopify?",
        answer:
          "In the Shopify admin, open Online Store → Themes → Edit code → layout/theme.liquid, and paste the snippet from your dashboard just above </body>.",
      },
      {
        question: "Is there a Shopify app?",
        answer: "No. Add the script in the theme. There is no listing in the Shopify App Store.",
      },
    ],
  },
  related: pickLinks("/integrations/wordpress", "/integrations", "/pricing", "/live-chat"),
};

export default async function WooCommerceChatbotPage() {
  const plans = await getPublicPlans();
  const paid = plans.filter((plan) => plan.price > 0 && !plan.isCustom);
  const sentence = `Plans are in rupees: free, then ${paid
    .map((plan) => `${plan.name} ₹${formatPrice(plan.price)}`)
    .join(", ")} a month. You pay the price shown through Razorpay.`;
  return (
    <LandingPage
      content={{
        ...content,
        answer: content.answer
          ? { ...content.answer, paragraphs: content.answer.paragraphs.map((paragraph) => (paragraph === "PRICE_SENTENCE" ? sentence : paragraph)) }
          : undefined,
      }}
    />
  );
}
