export type LandingFeature = {
  id: string;
  title: string;
  description: string;
  visual:
    | "chatbots"
    | "knowledge"
    | "widget"
    | "inbox"
    | "commerce"
    | "analytics"
    | "leads"
    | "tickets";
};

/** Eight standout platform capabilities for the landing features grid. */
export const landingFeatures: LandingFeature[] = [
  {
    id: "chatbots",
    title: "AI Chatbots",
    description:
      "GPT and Gemini assistants with brand voice, instructions, and knowledge-base modes.",
    visual: "chatbots",
  },
  {
    id: "knowledge",
    title: "Knowledge Base",
    description:
      "RAG search over your docs and PDFs so every answer stays grounded and accurate.",
    visual: "knowledge",
  },
  {
    id: "widget",
    title: "Chat Widget",
    description:
      "One-line embed with colors, greeting, position, and pre-chat forms — no custom CSS.",
    visual: "widget",
  },
  {
    id: "inbox",
    title: "Agent Inbox",
    description:
      "Live chats, human takeover, assignments, and quick replies in one workspace.",
    visual: "inbox",
  },
  {
    id: "commerce",
    title: "E-Commerce",
    description:
      "WooCommerce product search, order lookup, and rich product cards in chat.",
    visual: "commerce",
  },
  {
    id: "leads",
    title: "Lead Capture",
    description:
      "Auto-extract leads from conversations and track them in a simple pipeline.",
    visual: "leads",
  },
  {
    id: "tickets",
    title: "Ticketing",
    description:
      "Create and manage support tickets from chat with status and reply threads.",
    visual: "tickets",
  },
  {
    id: "analytics",
    title: "Analytics",
    description:
      "Volume, response time, satisfaction, and top questions at a glance.",
    visual: "analytics",
  },
];
