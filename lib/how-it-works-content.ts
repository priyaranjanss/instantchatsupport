import type { LucideIcon } from "lucide-react";
import {
  UserPlus,
  Bot,
  BookOpen,
  Code2,
  MessageCircle,
  BarChart3,
  Sparkles,
  ArrowRight,
  Settings2,
  Inbox,
} from "lucide-react";

export type WorkStep = {
  number: string;
  title: string;
  description: string;
  icon: LucideIcon;
  accent: string;
  iconColor: string;
  badgeClass: string;
  details: string[];
};

export type WorkPhase = {
  id: string;
  phase: string;
  title: string;
  description: string;
  icon: LucideIcon;
  accent: string;
  iconColor: string;
  badgeClass: string;
  steps: WorkStep[];
};

export const howItWorksPhases: WorkPhase[] = [
  {
    id: "setup",
    phase: "Phase 1",
    title: "Create Your Account & Pick a Plan",
    description:
      "Getting started takes under two minutes. Sign up, choose the plan that fits your scale, and you are inside the dashboard before your coffee cools.",
    icon: UserPlus,
    accent: "text-brand-violet",
    iconColor: "text-brand-violet",
    badgeClass: "border-brand-violet/50 bg-brand-violet/5",
    steps: [
      {
        number: "01",
        title: "Register & verify your email",
        description:
          "Create an account with your email address. A verification link arrives in seconds — click it and you land straight in the onboarding wizard.",
        icon: UserPlus,
        accent: "text-brand-violet",
        iconColor: "text-brand-violet",
        badgeClass: "border-brand-violet/50 bg-brand-violet/5",
        details: [
          "Email + password registration with instant verification",
          "Secure session with role-based access from day one",
          "Admin accounts available for platform operators",
        ],
      },
      {
        number: "02",
        title: "Choose your subscription plan",
        description:
          "Select from Starter, Professional, or Enterprise — each with clearly defined chatbot, conversation, and AI response limits. Pay via Stripe or PayPal.",
        icon: Sparkles,
        accent: "text-brand-violet",
        iconColor: "text-brand-violet",
        badgeClass: "border-brand-violet/50 bg-brand-violet/5",
        details: [
          "Tiered plans with transparent feature limits",
          "Secure Stripe checkout or PayPal payment",
          "Free trial available — no credit card required to start",
        ],
      },
    ],
  },
  {
    id: "build",
    phase: "Phase 2",
    title: "Build & Train Your Chatbot",
    description:
      "Create a chatbot, feed it your content, and configure how it should behave. No machine learning expertise required — the platform handles embeddings, indexing, and retrieval automatically.",
    icon: Bot,
    accent: "text-brand-blue",
    iconColor: "text-brand-blue",
    badgeClass: "border-brand-blue/50 bg-brand-blue/5",
    steps: [
      {
        number: "03",
        title: "Create a chatbot",
        description:
          "Give your bot a name, select an AI model (OpenAI GPT or Google Gemini), and set the response style — from strict knowledge-base-only to open creative replies.",
        icon: Bot,
        accent: "text-brand-blue",
        iconColor: "text-brand-blue",
        badgeClass: "border-brand-blue/50 bg-brand-blue/5",
        details: [
          "Multiple bots per account for different sites or departments",
          "Choose AI model per chatbot to balance quality and cost",
          "Custom system prompt for brand voice and policy rules",
        ],
      },
      {
        number: "04",
        title: "Build your knowledge base",
        description:
          "Add structured articles, upload PDFs or DOCX files, and organize content by category. The platform automatically chunks and embeds everything so your bot always answers from your content.",
        icon: BookOpen,
        accent: "text-brand-blue",
        iconColor: "text-brand-blue",
        badgeClass: "border-brand-blue/50 bg-brand-blue/5",
        details: [
          "Upload PDF, DOCX, TXT, and Markdown documents",
          "Auto-chunking and semantic embeddings on every save",
          "Retrieval-augmented generation (RAG) keeps answers accurate",
        ],
      },
      {
        number: "05",
        title: "Configure appearance & behavior",
        description:
          "Customize colors, fonts, launcher position, welcome message, and off-hours replies. Preview changes live before publishing to your website.",
        icon: Settings2,
        accent: "text-brand-blue",
        iconColor: "text-brand-blue",
        badgeClass: "border-brand-blue/50 bg-brand-blue/5",
        details: [
          "Full visual editor — no CSS required",
          "Set business hours with automatic off-hours messaging",
          "Live preview reflects changes in real time",
        ],
      },
    ],
  },
  {
    id: "deploy",
    phase: "Phase 3",
    title: "Deploy to Your Website",
    description:
      "Embed the chat widget on any site with a single line of JavaScript. WordPress and Shopify users get dedicated integration paths with zero manual coding.",
    icon: Code2,
    accent: "text-brand-teal",
    iconColor: "text-brand-teal",
    badgeClass: "border-brand-emerald/50 bg-brand-emerald/5",
    steps: [
      {
        number: "06",
        title: "Copy your embed snippet",
        description:
          "Grab the JavaScript snippet from your chatbot dashboard and paste it into your site's HTML before the closing body tag. The widget loads asynchronously and does not affect page speed.",
        icon: Code2,
        accent: "text-brand-teal",
        iconColor: "text-brand-teal",
        badgeClass: "border-brand-emerald/50 bg-brand-emerald/5",
        details: [
          "One-line JavaScript embed with your unique chatbot ID",
          "Asynchronous loading — zero impact on Core Web Vitals",
          "Domain & CORS restrictions keep the widget on approved sites only",
        ],
      },
      {
        number: "07",
        title: "Install on WordPress or Shopify",
        description:
          "Download the ready-made WordPress plugin ZIP directly from the dashboard and activate it in one click. Shopify merchants copy Liquid snippet instructions tailored for their storefront.",
        icon: Code2,
        accent: "text-brand-teal",
        iconColor: "text-brand-teal",
        badgeClass: "border-brand-emerald/50 bg-brand-emerald/5",
        details: [
          "Per-chatbot WordPress plugin download — no configuration needed",
          "Shopify Storefront and Admin API integration built in",
          "Product cards and order lookup work out of the box",
        ],
      },
    ],
  },
  {
    id: "engage",
    phase: "Phase 4",
    title: "Engage Visitors & Capture Leads",
    description:
      "From the moment a visitor opens the widget, the AI is working — answering questions, collecting contact details, identifying buying intent, and routing complex issues to your team.",
    icon: MessageCircle,
    accent: "text-brand-purple",
    iconColor: "text-brand-purple",
    badgeClass: "border-brand-purple/50 bg-brand-purple/5",
    steps: [
      {
        number: "08",
        title: "AI answers questions instantly",
        description:
          "Visitors ask questions in natural language. The bot performs semantic search across your knowledge base, retrieves the most relevant content, and generates a grounded, accurate reply — in 30+ languages.",
        icon: MessageCircle,
        accent: "text-brand-purple",
        iconColor: "text-brand-purple",
        badgeClass: "border-brand-purple/50 bg-brand-purple/5",
        details: [
          "Semantic RAG retrieval — answers grounded in your content",
          "Multilingual support across 30+ languages",
          "File attachments, emoji, and speech-to-text for visitors",
        ],
      },
      {
        number: "09",
        title: "Leads are captured automatically",
        description:
          "Pre-chat forms collect visitor name and email before the first message. The AI also monitors conversation context and creates lead records automatically when buying intent is detected.",
        icon: Sparkles,
        accent: "text-brand-purple",
        iconColor: "text-brand-purple",
        badgeClass: "border-brand-purple/50 bg-brand-purple/5",
        details: [
          "Pre-chat forms for name and email capture",
          "AI-driven lead extraction from conversation context",
          "Full lead records with status, value, tags, and notes",
        ],
      },
      {
        number: "10",
        title: "Complex issues go to your inbox",
        description:
          "When a visitor needs human help, the conversation appears in your agent inbox in real time. Agents reply directly, with clear distinction between human and AI messages, and can hand back to the bot when done.",
        icon: Inbox,
        accent: "text-brand-purple",
        iconColor: "text-brand-purple",
        badgeClass: "border-brand-purple/50 bg-brand-purple/5",
        details: [
          "Live inbox with real-time conversation updates",
          "Per-conversation AI toggle for seamless human handoff",
          "Quick reply templates, file attachments, and conversation assignment",
        ],
      },
    ],
  },
  {
    id: "optimize",
    phase: "Phase 5",
    title: "Measure, Optimize & Scale",
    description:
      "Every conversation feeds a reporting layer that tells you what is working, where visitors drop off, and how your team is performing — so you can keep improving without guesswork.",
    icon: BarChart3,
    accent: "text-brand-cyan",
    iconColor: "text-brand-cyan",
    badgeClass: "border-brand-cyan/50 bg-brand-cyan/5",
    steps: [
      {
        number: "11",
        title: "Track performance on the analytics dashboard",
        description:
          "Monitor message volume, average response time, satisfaction scores, resolution breakdown, lead conversion rates, and peak support hours — all in one view.",
        icon: BarChart3,
        accent: "text-brand-cyan",
        iconColor: "text-brand-cyan",
        badgeClass: "border-brand-cyan/50 bg-brand-cyan/5",
        details: [
          "Conversation, lead, and resolution analytics in one dashboard",
          "Satisfaction scores and peak-hour heatmaps",
          "CSV and PDF report export for stakeholder reviews",
        ],
      },
      {
        number: "12",
        title: "Refine your knowledge base over time",
        description:
          "Use analytics to find gaps — questions the bot could not answer well — and add or update knowledge entries. Re-embedding happens automatically on every save.",
        icon: BookOpen,
        accent: "text-brand-cyan",
        iconColor: "text-brand-cyan",
        badgeClass: "border-brand-cyan/50 bg-brand-cyan/5",
        details: [
          "Identify top unanswered questions from analytics",
          "Instant re-embedding on knowledge base updates",
          "Knowledge usage analytics to prioritize content efforts",
        ],
      },
      {
        number: "13",
        title: "Upgrade your plan as you grow",
        description:
          "Automatic plan limit enforcement means you never accidentally exceed your tier. When you are ready to scale, upgrade with one click from the billing settings — no migration or reconfiguration needed.",
        icon: ArrowRight,
        accent: "text-brand-cyan",
        iconColor: "text-brand-cyan",
        badgeClass: "border-brand-cyan/50 bg-brand-cyan/5",
        details: [
          "Automatic middleware prevents overages",
          "Self-service plan upgrades and downgrades",
          "All existing chatbots, leads, and data carry forward on upgrade",
        ],
      },
    ],
  },
];
