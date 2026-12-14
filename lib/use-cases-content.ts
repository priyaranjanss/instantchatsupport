import type { LucideIcon } from "lucide-react";
import {
  ShoppingCart,
  HeadphonesIcon,
  GraduationCap,
  Building2,
  Stethoscope,
  Globe,
  Banknote,
  Rocket,
} from "lucide-react";

export type UseCaseItem = {
  title: string;
  description: string;
};

export type UseCase = {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;
  accent: string;
  iconColor: string;
  badgeClass: string;
  items: UseCaseItem[];
};

export const useCases: UseCase[] = [
  {
    id: "ecommerce",
    title: "E-Commerce & Retail",
    description:
      "Answer product and policy questions from the pages you add. On WooCommerce, a shopper can see their own order after they confirm who they are.",
    icon: ShoppingCart,
    accent: "text-brand-orange",
    iconColor: "text-brand-orange",
    badgeClass: "border-brand-orange/50 bg-brand-orange/5",
    items: [
      {
        title: "Order status on WooCommerce",
        description: "With the store connection on, a shopper gives the order number or checkout email, plus the last 4 digits of their phone or their delivery PIN, and sees their order. Shopify stores get answers from your content only.",
      },
      {
        title: "Product questions in chat",
        description: "The assistant answers product questions from the pages and catalogue PDFs you add. On WooCommerce it can also find products in the store.",
      },
      {
        title: "Return questions",
        description: "The assistant explains the return policy you wrote. A person handles the return itself.",
      },
      {
        title: "Questions before checkout",
        description: "Answer sizing, delivery, and payment questions from your own pages while the shopper is still on the site.",
      },
      {
        title: "After delivery",
        description: "Answer warranty, exchange, and how-to-use questions from your own pages, and hand the chat to a person when it needs one.",
      },
    ],
  },
  {
    id: "saas-support",
    title: "SaaS Customer Support",
    description:
      "Deflect repetitive tickets, reduce support volume, and keep customers happy — without scaling your headcount.",
    icon: HeadphonesIcon,
    accent: "text-brand-blue",
    iconColor: "text-brand-blue",
    badgeClass: "border-brand-blue/50 bg-brand-blue/5",
    items: [
      {
        title: "Knowledge-base deflection",
        description: "Automatically answer FAQs, how-to questions, and troubleshooting steps pulled from your documentation.",
      },
      {
        title: "Tiered escalation",
        description: "Simple issues are resolved by AI. Complex ones are routed to your agent inbox with full conversation context attached.",
      },
      {
        title: "Onboarding assistance",
        description: "Guide new users through setup steps, feature discovery, and account configuration — reducing time-to-value.",
      },
      {
        title: "Bug and feedback collection",
        description: "Visitors can open a ticket from the chat and track it with an access code.",
      },
      {
        title: "Multi-product support",
        description: "Deploy separate chatbots per product or tier with distinct knowledge bases and response styles from one account.",
      },
    ],
  },
  {
    id: "education",
    title: "Education & E-Learning",
    description:
      "Support students and staff around the clock — answering admissions questions, course queries, and technical help without manual effort.",
    icon: GraduationCap,
    accent: "text-brand-violet",
    iconColor: "text-brand-violet",
    badgeClass: "border-brand-violet/50 bg-brand-violet/5",
    items: [
      {
        title: "Admissions Q&A",
        description: "Answer prospective student questions about programs, deadlines, fees, and eligibility automatically — any time of day.",
      },
      {
        title: "Course and schedule lookup",
        description: "Help enrolled students find timetables, assignment deadlines, and module information without contacting staff.",
      },
      {
        title: "Technical support for LMS",
        description: "Resolve common login issues, platform navigation questions, and submission problems through the AI without IT intervention.",
      },
      {
        title: "Replies in the visitor's language",
        description: "The assistant can reply in the visitor's language when the model supports it. There is no separate translation setting.",
      },
      {
        title: "A second chatbot for staff",
        description: "Paid plans include more than one chatbot, so staff questions can have their own knowledge base. Lock it to your own domain.",
      },
    ],
  },
  {
    id: "enterprise",
    title: "Enterprise & Internal Tools",
    description:
      "Deploy internal AI assistants that help employees find answers, follow processes, and get unblocked — without waiting for IT or HR.",
    icon: Building2,
    accent: "text-brand-teal",
    iconColor: "text-brand-teal",
    badgeClass: "border-brand-teal/50 bg-brand-teal/5",
    items: [
      {
        title: "HR policy assistant",
        description: "Employees ask about leave policies, benefits, onboarding steps, and compliance rules — the AI answers from your HR documentation.",
      },
      {
        title: "IT helpdesk automation",
        description: "Answer how-to questions from your IT guides. The assistant cannot reset passwords or grant access; a person does that.",
      },
      {
        title: "Procurement and process guides",
        description: "Train the bot on procurement workflows, approval processes, and vendor information so staff can self-serve instantly.",
      },
      {
        title: "Domain-restricted deployment",
        description: "Set the chatbot's website and the widget only runs on that domain and its subdomains.",
      },
      {
        title: "A chatbot per department",
        description: "Each department can have its own chatbot, knowledge base, and conversation inbox.",
      },
    ],
  },
  {
    id: "healthcare",
    title: "Healthcare & Wellness",
    description:
      "Answer timing, fee, and service questions from your published pages. It is not a medical tool, so keep patient records out of it.",
    icon: Stethoscope,
    accent: "text-brand-teal",
    iconColor: "text-brand-teal",
    badgeClass: "border-brand-emerald/50 bg-brand-emerald/5",
    items: [
      {
        title: "Appointment FAQ",
        description: "Answer common booking questions — what to bring, cancellation policy, location, and preparation instructions — without staff involvement.",
      },
      {
        title: "Service and treatment information",
        description: "Describe treatments, procedures, pricing, and eligibility criteria accurately from your published content.",
      },
      {
        title: "After-hours support",
        description: "The assistant keeps answering from your published content when staff are offline. It does not show a scheduled out-of-office message or open a ticket on a timer.",
      },
      {
        title: "Not a diagnosis tool",
        description: "The assistant repeats your published clinic pages. It does not assess symptoms or give medical advice.",
      },
      {
        title: "Lead capture for private clinics",
        description: "Collect patient name, contact, and treatment interest before connecting them with a consultant or booking team.",
      },
    ],
  },
  {
    id: "agency",
    title: "Agencies & Freelancers",
    description:
      "Chatbots you can hand to clients as part of a web design, marketing, or development package.",
    icon: Rocket,
    accent: "text-brand-purple",
    iconColor: "text-brand-purple",
    badgeClass: "border-brand-purple/50 bg-brand-purple/5",
    items: [
      {
        title: "Client chatbot management",
        description: "Manage multiple client chatbots from one account — each with its own knowledge base and inbox.",
      },
      {
        title: "One-click WordPress deployment",
        description: "Export a per-client WordPress plugin ZIP directly from the dashboard and hand it over with zero additional setup.",
      },
      {
        title: "A chatbot for each client",
        description: "Give each client their own assistant, welcome message, and knowledge base. Every widget uses the same product design.",
      },
      {
        title: "Lead capture for client campaigns",
        description: "Pre-chat forms and AI lead extraction save names and numbers as leads. Export them as CSV for the client's CRM or sheet.",
      },
      {
        title: "Recurring value for retainers",
        description: "Offer ongoing chatbot training, knowledge base updates, and analytics reviews as a managed service add-on.",
      },
    ],
  },
  {
    id: "global",
    title: "Global Businesses",
    description:
      "Reach customers wherever they are with consistent, always-on support — no separate teams per region needed.",
    icon: Globe,
    accent: "text-brand-cyan",
    iconColor: "text-brand-cyan",
    badgeClass: "border-brand-cyan/50 bg-brand-cyan/5",
    items: [
      {
        title: "24/7 coverage across time zones",
        description: "AI handles support around the clock so customers in every region get instant answers regardless of your team's hours.",
      },
      {
        title: "Localised knowledge bases",
        description: "Maintain region-specific content within the same account by creating separate chatbots per market.",
      },
      {
        title: "Pricing questions from your content",
        description: "Answer currency and pricing questions from the knowledge base you maintain for each chatbot.",
      },
      {
        title: "Answers outside staff hours",
        description: "The assistant keeps answering from the knowledge base when your team is offline. There is no per-chatbot business-hours schedule.",
      },
    ],
  },
  {
    id: "fintech",
    title: "Fintech & Financial Services",
    description:
      "Answer routine questions from your published documents, capture leads, and lock the widget to your own domain.",
    icon: Banknote,
    accent: "text-brand-amber-dark",
    iconColor: "text-brand-orange",
    badgeClass: "border-brand-orange/50 bg-brand-orange/5",
    items: [
      {
        title: "Product and plan explanations",
        description: "Answer questions about account types, interest rates, fees, and eligibility criteria from your published documentation.",
      },
      {
        title: "Lead qualification for advisors",
        description: "Capture customer details with a pre-chat form and AI lead extraction, then hand the chat to an advisor.",
      },
      {
        title: "Secure domain restrictions",
        description: "Set the chatbot's website and the widget will not load on other sites.",
      },
      {
        title: "Knowledge-base-only replies",
        description: "Set the chatbot to knowledge-base-only so answers stay on the content you uploaded.",
      },
      {
        title: "Support ticket escalation",
        description: "Move account questions to a ticket your team handles, with the chat attached. Never ask for passwords or full card numbers in chat.",
      },
    ],
  },
];
