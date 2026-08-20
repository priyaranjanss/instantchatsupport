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

/** Four standout platform capabilities for the landing features grid. */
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
    id: "leads",
    title: "Lead Capture",
    description:
      "Auto-extract leads from conversations and track them in a simple pipeline.",
    visual: "leads",
  },
  {
    id: "analytics",
    title: "Analytics",
    description:
      "Volume, response time, satisfaction, and top questions at a glance.",
    visual: "analytics",
  },
];
