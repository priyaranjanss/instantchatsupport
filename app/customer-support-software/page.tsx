import { LandingPage, SOLUTION_LINKS, type LandingContent } from "@/components/site/landing";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 300;
export const metadata = pageMetadata({
  path: "/customer-support-software",
  absoluteTitle: true,
  title: "Customer Support Software for Small Business in India",
  description:
    "AI chatbot, live chat, shared inbox, ticketing, and lead capture in one tool for small teams. Free plan, paid plans in INR with GST invoices, and no per-seat pricing.",
});

const content: LandingContent = {
  path: "/customer-support-software",
  breadcrumb: "Customer support software",
  eyebrow: "Customer support software",
  title: (
    <>
      Customer support software for <span className="text-gradient">small teams in India</span>
    </>
  ),
  description:
    "Small businesses don't need five separate tools for chat, a help desk, an FAQ bot, and a lead list. Instant Chat Support puts them in one workspace, answers routine questions with AI, and charges a flat monthly price in rupees.",
  answer: {
    title: "What is the best customer support software for a small business?",
    paragraphs: [
      "The best tool is the one your team will actually keep up with. For most small businesses that means three things. Customers get a fast answer on the channel they already use, your website. The few people answering have one inbox, not several. And the cost is predictable.",
      "Big help desks like Zendesk, Freshdesk, and Intercom are built for large support teams and usually charge per agent, per month, in US dollars. Free live chat tools are cheap but leave every question for a person to answer. An AI-first tool sits in between: the assistant answers routine questions from your own content, and your team handles the rest.",
      "Instant Chat Support is built for that middle ground. It has a free plan, flat monthly plans in INR with GST invoices, and no per-seat charges.",
    ],
  },
  cards: {
    eyebrow: "In one workspace",
    title: "Everything a small support team needs",
    items: [
      { title: "AI chatbot", body: "Answers from your PDFs, web pages, and FAQs, in the customer's language, at any hour." },
      { title: "Live chat with handoff", body: "Customers can ask for a person, and agents reply in the same chat window." },
      { title: "Shared inbox", body: "Every conversation in one place, with assignment, filters, tags, ratings, and quick replies." },
      { title: "Ticketing", body: "Turn chats and complaints into tickets with status and priority, tracked by the customer." },
      { title: "Lead capture", body: "Contact details from chats are saved as leads with a status pipeline and CSV export." },
      { title: "Analytics", body: "See conversation volume, resolution breakdown, and lead conversion, and export reports." },
    ],
  },
  table: {
    eyebrow: "Compared",
    title: "Large help desk vs. Instant Chat Support",
    description: "General differences in approach. Compare current plans on each vendor's own pricing page before deciding.",
    columns: ["", "Typical enterprise help desk", "Instant Chat Support"],
    rows: [
      ["Pricing model", "Per agent per month, often in USD", "Flat monthly plan in INR"],
      ["AI answers", "Often a paid add-on or charged per resolution", "Included in plan limits"],
      ["Setup", "Configure channels, workflows, and SLAs", "Add content, paste one script tag"],
      ["GST invoice", "Varies by vendor", "Indian GST invoice with your GSTIN"],
      ["Free plan", "Varies; often a trial only", "Yes, one chatbot"],
    ],
  },
  faq: {
    title: "Choosing support software",
    items: [
      {
        question: "What is the best customer service software for small businesses?",
        answer:
          "Pick the one that matches how customers contact you and what you can afford per month. If most questions arrive through your website and repeat often, an AI chatbot with live chat handoff and simple ticketing covers most needs without an enterprise help desk.",
      },
      {
        question: "How can a small business provide 24/7 customer support?",
        answer:
          "Let an AI assistant answer common questions at any hour from your own content, show an off-hours message that sets expectations, and turn anything it can't solve into a ticket your team picks up in the morning.",
      },
      {
        question: "How do I automate customer support with AI?",
        answer:
          "Start with your most-asked questions. Add the documents that answer them to the chatbot's knowledge base, put the chat widget on your site, and review conversations weekly to fill gaps. Keep a human handoff for anything sensitive.",
      },
      {
        question: "Is there customer support software priced in rupees?",
        answer:
          "Yes. Every Instant Chat Support plan is priced and billed in INR through Razorpay, with GST included and a GST invoice available.",
      },
    ],
  },
  related: SOLUTION_LINKS.filter((link) => link.href !== "/customer-support-software").slice(0, 6),
};

export default function CustomerSupportSoftwarePage() {
  return <LandingPage content={content} />;
}
