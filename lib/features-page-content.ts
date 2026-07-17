import type { LucideIcon } from "lucide-react";
import {
  Bot,
  BookOpen,
  MessageSquare,
  Palette,
  ShoppingCart,
  Inbox,
  Users,
  Ticket,
  BarChart3,
  CreditCard,
  Shield,
} from "lucide-react";

export type FeatureItem = {
  title: string;
  description: string;
};

export type FeatureCategory = {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;
  accent: string;
  iconColor: string;
  badgeClass: string;
  features: FeatureItem[];
};

export const featureCategories: FeatureCategory[] = [
  {
    id: "ai-chatbots",
    title: "AI-Powered Chatbots",
    description: "Deploy intelligent assistants that understand context and respond in your brand voice.",
    icon: Bot,
    accent: "text-brand-violet",
    iconColor: "text-brand-violet",
    badgeClass: "border-brand-violet/50 bg-brand-violet/5",
    features: [
      {
        title: "Multiple chatbots per account",
        description: "Create and manage separate bots for different websites, brands, or departments from one dashboard.",
      },
      {
        title: "Leading AI models",
        description: "Choose from OpenAI GPT and Google Gemini models, configurable per chatbot for quality and cost.",
      },
      {
        title: "Response style control",
        description: "Set strict knowledge-base-only, balanced, or creative modes to match how formal or flexible replies should be.",
      },
      {
        title: "Custom AI instructions",
        description: "Define system prompts and behavior rules so every bot follows your policies and tone of voice.",
      },
      {
        title: "Per-conversation AI toggle",
        description: "Agents can turn AI on or off for any live thread when a human needs to take over.",
      },
      {
        title: "30+ languages",
        description: "Serve global audiences with multilingual response support built into each chatbot.",
      },
    ],
  },
  {
    id: "knowledge-base",
    title: "Knowledge Base & RAG",
    description: "Ground every answer in your own content with semantic search and automatic indexing.",
    icon: BookOpen,
    accent: "text-brand-blue",
    iconColor: "text-brand-blue",
    badgeClass: "border-brand-blue/50 bg-brand-blue/5",
    features: [
      {
        title: "Structured knowledge entries",
        description: "Organize articles by title, category, and content — editable from the dashboard or per-bot training pages.",
      },
      {
        title: "Semantic search (RAG)",
        description: "Retrieve the most relevant knowledge chunks using embeddings and cosine similarity, not just keywords.",
      },
      {
        title: "Auto-chunking & embeddings",
        description: "New and updated entries are automatically split and embedded so answers stay accurate as content grows.",
      },
      {
        title: "Document parsing",
        description: "Upload PDF, DOCX, TXT, and Markdown files to expand your knowledge base without manual copy-paste.",
      },
      {
        title: "Public help center",
        description: "Publish a searchable, customer-facing knowledge base portal with categorized articles and self-service search.",
      },
      {
        title: "Knowledge analytics",
        description: "Monitor how your knowledge base is used and which topics drive the most support volume.",
      },
    ],
  },
  {
    id: "widget",
    title: "Embeddable Chat Widget",
    description: "Add live AI support to any website with a lightweight script and a polished visitor experience.",
    icon: MessageSquare,
    accent: "text-brand-teal",
    iconColor: "text-brand-teal",
    badgeClass: "border-brand-emerald/50 bg-brand-emerald/5",
    features: [
      {
        title: "One-line embed",
        description: "Drop a JavaScript snippet on your site with your chatbot ID — no complex integration required.",
      },
      {
        title: "Pre-chat visitor forms",
        description: "Collect name and email before the first message to identify visitors and capture leads early.",
      },
      {
        title: "Conversation history",
        description: "Returning visitors can browse and continue past chats without starting over.",
      },
      {
        title: "File attachments",
        description: "Let customers share screenshots, invoices, or documents directly in the chat window.",
      },
      {
        title: "Emoji & sound notifications",
        description: "A familiar messaging UI with emoji picker and optional audio alerts for new messages.",
      },
      {
        title: "Speech-to-text input",
        description: "Visitors can dictate messages using browser speech recognition for faster mobile support.",
      },
      {
        title: "Live widget preview",
        description: "Preview appearance and behavior in real time before publishing to your live site.",
      },
    ],
  },
  {
    id: "customization",
    title: "Widget Customization",
    description: "Match the chat experience to your brand without writing custom CSS.",
    icon: Palette,
    accent: "text-brand-purple",
    iconColor: "text-brand-purple",
    badgeClass: "border-brand-purple/50 bg-brand-purple/5",
    features: [
      {
        title: "Full appearance editor",
        description: "Customize colors, fonts, bubble styles, input area, corner radius, shadows, and launcher position.",
      },
      {
        title: "Four corner positions",
        description: "Place the chat button in any corner of the screen to fit your layout and UX preferences.",
      },
      {
        title: "Custom welcome message",
        description: "Set a personalized greeting and bot name that displays when visitors first open the chat widget.",
      },
      {
        title: "Off-hours messaging",
        description: "Define business hours and display an out-of-office message when support is unavailable.",
      },
      {
        title: "WordPress plugin export",
        description: "Download a ready-made plugin ZIP per chatbot for quick WordPress installation.",
      },
      {
        title: "Shopify theme snippets",
        description: "Copy Liquid integration instructions designed for Shopify storefronts.",
      },
    ],
  },
  {
    id: "ecommerce",
    title: "E-Commerce Integrations",
    description: "Turn support chats into sales and order assistance with native store connections.",
    icon: ShoppingCart,
    accent: "text-brand-amber-dark",
    iconColor: "text-brand-orange",
    badgeClass: "border-brand-orange/50 bg-brand-orange/5",
    features: [
      {
        title: "WooCommerce integration",
        description: "Search products, look up orders by email or order number, and answer shipping questions from chat.",
      },
      {
        title: "Shopify integration",
        description: "Surface products, manage carts, process checkout flows, and retrieve order status via Storefront and Admin APIs.",
      },
      {
        title: "Inline product cards",
        description: "Display WooCommerce or Shopify products directly inside the conversation as rich cards.",
      },
      {
        title: "AI return tickets",
        description: "Let the AI create return or support tickets from chat context with automatic email confirmation.",
      },
      {
        title: "E-commerce quick replies",
        description: "Optional shortcut buttons for common store actions when a commerce integration is enabled.",
      },
    ],
  },
  {
    id: "inbox",
    title: "Agent Inbox & Conversations",
    description: "Give your team a unified workspace to monitor, reply, and resolve customer chats.",
    icon: Inbox,
    accent: "text-brand-teal",
    iconColor: "text-brand-teal",
    badgeClass: "border-brand-emerald/50 bg-brand-emerald/5",
    features: [
      {
        title: "Live and history views",
        description: "Switch between active conversations and archived threads with automatic refresh while the page is open.",
      },
      {
        title: "Human agent replies",
        description: "Respond as an agent, with messages clearly distinguished from AI-generated replies.",
      },
      {
        title: "Conversation assignment",
        description: "Assign chats to specific team members and filter by assigned agent to balance workload across your team.",
      },
      {
        title: "Smart filters",
        description: "Filter by status, priority, website source, and free-text search to find the right thread fast.",
      },
      {
        title: "Quick reply templates",
        description: "Use saved greeting, support, and closing snippets to respond consistently and quickly.",
      },
      {
        title: "Agent file attachments",
        description: "Send files, links, and resources from the inbox during live support sessions.",
      },
      {
        title: "Ratings & tags",
        description: "View visitor satisfaction ratings and conversation tags in the sidebar for quality tracking.",
      },
      {
        title: "Auto-close on inactivity",
        description: "Automatically resolve idle conversations so your queue stays organized.",
      },
    ],
  },
  {
    id: "leads",
    title: "Lead Management",
    description: "Capture and nurture prospects surfaced from every support conversation.",
    icon: Users,
    accent: "text-brand-cyan-dark",
    iconColor: "text-brand-cyan",
    badgeClass: "border-brand-cyan/50 bg-brand-cyan/5",
    features: [
      {
        title: "Lead records",
        description: "Track name, email, phone, company, status, value, probability, tags, interests, and notes in one place.",
      },
      {
        title: "AI lead extraction",
        description: "Analyze conversations automatically to create or update leads when buying intent is detected.",
      },
      {
        title: "Manual lead creation",
        description: "Add leads directly from the dashboard when your team identifies opportunities offline.",
      },
      {
        title: "Filters & pipeline stats",
        description: "Slice leads by status, chatbot, and time range with summary statistics at a glance.",
      },
      {
        title: "CSV export",
        description: "Export filtered lead lists for CRM import or offline reporting.",
      },
      {
        title: "Conversation traceability",
        description: "Jump from any lead back to the originating chat for full context.",
      },
    ],
  },
  {
    id: "ticketing",
    title: "Support Ticketing",
    description: "Handle platform support and end-customer tickets without leaving the ecosystem.",
    icon: Ticket,
    accent: "text-brand-amber-dark",
    iconColor: "text-brand-orange",
    badgeClass: "border-brand-orange/50 bg-brand-orange/5",
    features: [
      {
        title: "Platform support tickets",
        description: "Users open tickets to your team with categories, priority, assignment, threaded messages, and attachments.",
      },
      {
        title: "Chatbot visitor tickets",
        description: "End customers submit tickets tied to a specific chatbot, managed from your dashboard.",
      },
      {
        title: "Public ticket submission",
        description: "Visitors submit tickets via a dedicated page linked from the widget — no account required.",
      },
      {
        title: "Visitor ticket portal",
        description: "Customers look up and reply to tickets by email through a self-service portal.",
      },
    ],
  },
  {
    id: "analytics",
    title: "Analytics & Usage",
    description: "Measure performance, satisfaction, and plan consumption with actionable dashboards.",
    icon: BarChart3,
    accent: "text-brand-blue",
    iconColor: "text-brand-blue",
    badgeClass: "border-brand-blue/50 bg-brand-blue/5",
    features: [
      {
        title: "Conversation analytics",
        description: "Track message volume, average response time, satisfaction scores, peak hours, and top questions.",
      },
      {
        title: "Resolution breakdown",
        description: "See how conversations are resolved — by AI, by agents, or automatically — to optimize workflows.",
      },
      {
        title: "Lead conversion stats",
        description: "Monitor lead funnel performance alongside support metrics on the analytics dashboard.",
      },
      {
        title: "Report export",
        description: "Download CSV or PDF reports of conversations, leads, and usage data for offline analysis or stakeholder presentations.",
      },
      {
        title: "Plan usage & limits",
        description: "View chatbots, conversations, AI responses, leads, and messages against your subscription caps.",
      },
      {
        title: "Enforced plan limits",
        description: "Automatic middleware prevents overages so billing stays predictable as you scale.",
      },
    ],
  },
  {
    id: "billing",
    title: "Billing & Subscriptions",
    description: "Flexible plans, trials, and payment options to grow from startup to enterprise.",
    icon: CreditCard,
    accent: "text-brand-amber-dark",
    iconColor: "text-brand-orange",
    badgeClass: "border-brand-orange/50 bg-brand-orange/5",
    features: [
      {
        title: "Tiered subscription plans",
        description: "Starter, Professional, and Enterprise tiers with configurable limits and feature sets.",
      },
      {
        title: "Stripe checkout",
        description: "Secure subscription checkout, session verification, webhooks, and cancellation flows.",
      },
      {
        title: "PayPal payments",
        description: "Alternative payment path with order creation and capture for global customers.",
      },
      {
        title: "Free trial",
        description: "Configurable trial period with reminders and automated expiry handling.",
      },
      {
        title: "Guided onboarding",
        description: "Plan selection, payment, and setup wizard to get new accounts live quickly.",
      },
      {
        title: "Self-service billing settings",
        description: "Users manage plan changes, payment methods, and profile details from the dashboard.",
      },
    ],
  },
  {
    id: "security",
    title: "Security & Account",
    description: "Enterprise-ready controls to protect your data, widget, and team access.",
    icon: Shield,
    accent: "text-brand-pink",
    iconColor: "text-brand-pink",
    badgeClass: "border-brand-pink/50 bg-brand-pink/5",
    features: [
      {
        title: "Domain & CORS restrictions",
        description: "Restrict widget access to approved website URLs so your bot only runs where you allow it.",
      },
      {
        title: "Secure authentication",
        description: "Register, login, email verification, and password reset with role-based access for admins and super-admins.",
      },
      {
        title: "Account suspension controls",
        description: "Super-admins can suspend admin accounts when policy or billing issues require intervention.",
      },
      {
        title: "In-app notifications",
        description: "Real-time alerts for new leads, messages, conversations, and tickets in the dashboard header.",
      },
      {
        title: "Super-admin broadcast messaging",
        description: "Send announcements to all or selected admins with a template library and variable support.",
      },
      {
        title: "Customizable site branding",
        description: "Configure site name, logo, SEO metadata, and contact details from the super-admin settings panel.",
      },
    ],
  },
];
