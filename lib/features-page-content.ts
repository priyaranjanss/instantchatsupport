import type { LucideIcon } from "lucide-react";
import {
  Bot,
  BookOpen,
  MessageSquare,
  Palette,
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
    title: "AI chatbots",
    description: "One assistant per site. It answers from the content you add, then a person can take over.",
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
        title: "One chat model for the workspace",
        description: "Replies use the chat model configured for the account. There is no separate model picker on each chatbot.",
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

    ],
  },
  {
    id: "knowledge-base",
    title: "Your content",
    description: "Answers come from the pages, PDFs, and notes you add. They are not looked up on the open web.",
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
        title: "Test search",
        description: "Type a question and see which passages the assistant would use, before a customer asks.",
      },
      {
        title: "Web pages stay current",
        description: "Pages you import by URL are re-read about once a day, and a WordPress site tells ICS when a page is published. When a page changes, its answers are rebuilt automatically.",
      },
    ],
  },
  {
    id: "widget",
    title: "Chat widget",
    description: "A chat button for any website. It loads after the page, so it does not block the first paint.",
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
        title: "Emoji picker",
        description: "A familiar messaging UI with an emoji picker, so visitors can reply the way they would anywhere else.",
      },
      {
        title: "Speech-to-text input",
        description: "Visitors can dictate messages using browser speech recognition for faster mobile support.",
      },
      {
        title: "Live widget preview",
        description: "Try a conversation in the dashboard before you install the widget on your site.",
      },
    ],
  },
  {
    id: "customization",
    title: "Widget on your site",
    description: "Write the greeting, then publish with a script tag or the WordPress plugin. WooCommerce stores use that same plugin.",
    icon: Palette,
    accent: "text-brand-purple",
    iconColor: "text-brand-purple",
    badgeClass: "border-brand-purple/50 bg-brand-purple/5",
    features: [
      {
        title: "Custom welcome message",
        description: "Write the first message visitors see when they open the chat.",
      },
      {
        title: "WordPress plugin export",
        description: "Download a ready-made plugin ZIP per chatbot for quick WordPress installation.",
      },
      {
        title: "WooCommerce orders and products",
        description: "Run a WooCommerce store? Switch it on in settings and the chatbot looks up a customer's order (after they confirm their billing email) and searches your products, live, with a read-only API key.",
      },

    ],
  },
  {
    id: "inbox",
    title: "Shared inbox",
    description: "Every website chat in one place. A person can take over, and hand the thread back to the AI.",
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
        title: "Smart filters",
        description: "Filter by status, priority, and chatbot, and search the thread text, to find the right conversation.",
      },
      {
        title: "Quick replies",
        description: "The inbox composer has a Quick replies control with greeting, support, and closing snippets.",
      },
      {
        title: "Visitor ratings",
        description: "Visitors rate a chat from the widget. The score is shown on the conversation in the inbox.",
      },
      {
        title: "Resolve from the inbox",
        description: "An agent marks a chat resolved, or the assistant closes it when the visitor ends the conversation. Idle chats are not closed on a timer.",
      },
    ],
  },
  {
    id: "leads",
    title: "Leads",
    description: "Names and numbers from a chat are saved as leads you can filter and export.",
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
    title: "Tickets",
    description: "A visitor can open a ticket from the widget and track it later with an access code.",
    icon: Ticket,
    accent: "text-brand-amber-dark",
    iconColor: "text-brand-orange",
    badgeClass: "border-brand-orange/50 bg-brand-orange/5",
    features: [
      {
        title: "Platform support tickets",
        description: "Visitors open tickets with a category, priority, threaded messages, and attachments. A platform administrator can assign a ticket.",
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
    title: "Reports",
    description: "See volume, ratings, peak hours, and how much of the plan you have used.",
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
        title: "Plan limits that never leave a customer hanging",
        description: "Limits keep your bill predictable. If a limit is reached, the chatbot takes the visitor's message, hands the chat to you, and emails you, instead of showing an error.",
      },
    ],
  },
  {
    id: "billing",
    title: "Billing",
    description: "Free plan, then flat monthly prices in rupees. Checkout is Razorpay. You pay the price shown.",
    icon: CreditCard,
    accent: "text-brand-amber-dark",
    iconColor: "text-brand-orange",
    badgeClass: "border-brand-orange/50 bg-brand-orange/5",
    features: [
      {
        title: "Four plans",
        description: "Free, Starter at ₹599, Professional at ₹2,999, and Enterprise at ₹6,999 a month. Limits are on the pricing page.",
      },
      {
        title: "Razorpay checkout",
        description: "Secure subscription checkout with order creation, payment verification, and cancellation flows.",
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
        description: "Users manage plan changes, billing details, and profile details from the dashboard. Card numbers are handled by Razorpay and are not stored here.",
      },
    ],
  },
  {
    id: "security",
    title: "Account and access",
    description: "Email login, and a widget that only runs on the sites you allow.",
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
        description: "Register, log in, verify your email, and reset your password. Each workspace has one owner account.",
      },
      {
        title: "In-app notifications",
        description: "The dashboard bell flags new leads, messages, conversations, and tickets.",
      },
    ],
  },
];
