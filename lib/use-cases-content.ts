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
      "Turn your store's support into a sales engine. The AI handles order lookups, product questions, and returns — so your team focuses on growth.",
    icon: ShoppingCart,
    accent: "text-brand-orange",
    iconColor: "text-brand-orange",
    badgeClass: "border-brand-orange/50 bg-brand-orange/5",
    items: [
      {
        title: "Instant order tracking",
        description: "Customers look up order status, shipping updates, and delivery estimates without waiting for an agent.",
      },
      {
        title: "Product discovery in chat",
        description: "The AI surfaces matching products from WooCommerce or Shopify and displays them as inline cards during the conversation.",
      },
      {
        title: "Automated return requests",
        description: "Visitors initiate returns directly in the widget — the AI creates a support ticket and sends a confirmation email automatically.",
      },
      {
        title: "Cart and checkout assistance",
        description: "Help shoppers complete purchases by answering last-minute questions about sizing, compatibility, or shipping costs in real time.",
      },
      {
        title: "Post-purchase support",
        description: "Reduce churn with proactive support for warranty questions, exchange requests, and product usage guidance after delivery.",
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
        description: "Let users report issues through the chat widget and auto-create categorised support tickets with priority tagging.",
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
        title: "Multilingual student support",
        description: "Serve international students in their native language with 30+ language support built into every chatbot.",
      },
      {
        title: "Staff knowledge base",
        description: "Give faculty and admin staff a private internal bot trained on HR policies, procedures, and operational guides.",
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
        description: "Handle password resets, software access requests, and device setup guides via an internal chatbot before tickets reach IT.",
      },
      {
        title: "Procurement and process guides",
        description: "Train the bot on procurement workflows, approval processes, and vendor information so staff can self-serve instantly.",
      },
      {
        title: "Domain-restricted deployment",
        description: "Lock the widget to internal domains and corporate networks using CORS and domain restrictions for secure internal use.",
      },
      {
        title: "Role-based access",
        description: "Separate chatbots for different departments — each with their own knowledge base, agents, and conversation inbox.",
      },
    ],
  },
  {
    id: "healthcare",
    title: "Healthcare & Wellness",
    description:
      "Provide patients and clients with fast, accurate information while keeping sensitive interactions private and compliant.",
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
        description: "Capture patient queries out of hours with a clear off-hours message and auto-created tickets for follow-up the next day.",
      },
      {
        title: "Symptom triage guidance",
        description: "Direct patients to the right care pathway — urgent care, GP, or self-help resources — based on their described symptoms.",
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
      "White-label chatbots for your clients. Deliver branded AI support as part of your web design, marketing, or development packages.",
    icon: Rocket,
    accent: "text-brand-purple",
    iconColor: "text-brand-purple",
    badgeClass: "border-brand-purple/50 bg-brand-purple/5",
    items: [
      {
        title: "Client chatbot management",
        description: "Manage multiple client chatbots from one account — each with separate branding, knowledge bases, and inboxes.",
      },
      {
        title: "One-click WordPress deployment",
        description: "Export a per-client WordPress plugin ZIP directly from the dashboard and hand it over with zero additional setup.",
      },
      {
        title: "Branded widget per client",
        description: "Customise colours, fonts, launcher position, and welcome message to match each client's brand exactly.",
      },
      {
        title: "Lead capture for client campaigns",
        description: "Configure pre-chat forms and AI lead extraction to feed client CRMs with qualified prospects from every website visit.",
      },
      {
        title: "Recurring value for retainers",
        description: "Offer ongoing chatbot training, knowledge base updates, and analytics reviews as a managed service add-on.",
      },
    ],
  },
  {
    id: "global",
    title: "Global & Multilingual Businesses",
    description:
      "Reach customers wherever they are, in the language they speak, without maintaining separate support teams per region.",
    icon: Globe,
    accent: "text-brand-cyan",
    iconColor: "text-brand-cyan",
    badgeClass: "border-brand-cyan/50 bg-brand-cyan/5",
    items: [
      {
        title: "30+ language support",
        description: "The AI detects and responds in the visitor's language automatically — no separate bots or manual translation needed.",
      },
      {
        title: "Localised knowledge bases",
        description: "Maintain region-specific content within the same account by creating separate chatbots per market.",
      },
      {
        title: "24/7 coverage across time zones",
        description: "AI handles support around the clock so customers in every region get instant answers regardless of your team's hours.",
      },
      {
        title: "Multi-currency e-commerce support",
        description: "Assist shoppers with currency and pricing questions across your WooCommerce or Shopify stores in any region.",
      },
      {
        title: "Timezone-aware off-hours messaging",
        description: "Configure business hours per chatbot so out-of-office messages reflect the correct local schedule for each market.",
      },
    ],
  },
  {
    id: "fintech",
    title: "Fintech & Financial Services",
    description:
      "Automate routine customer queries, capture qualified leads, and keep sensitive data protected with domain-level security controls.",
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
        description: "Capture investor or customer details with pre-chat forms and AI intent detection before routing to a financial advisor.",
      },
      {
        title: "Secure domain restrictions",
        description: "Lock the widget to your verified domains using CORS restrictions so the bot cannot be embedded on unauthorised sites.",
      },
      {
        title: "Compliance-aware responses",
        description: "Set strict knowledge-base-only mode to ensure the AI only answers from approved content — never generates speculative advice.",
      },
      {
        title: "Support ticket escalation",
        description: "Route sensitive account issues to your support team via structured tickets with priority, category, and full chat context.",
      },
    ],
  },
];
