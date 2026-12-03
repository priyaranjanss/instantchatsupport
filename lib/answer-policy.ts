import type { RetrievalConfidence, RetrievalMode } from "@/lib/rag-rank";

export type ResponseStyle = "strict" | "balanced" | "creative";

export function normalizeResponseStyle(value: unknown): ResponseStyle {
  if (value === "strict" || value === "creative" || value === "balanced") return value;
  return "balanced";
}

export function answerGenerationSettings(input: {
  sentiment: boolean;
  style: ResponseStyle;
  mode: RetrievalMode;
  confidence: RetrievalConfidence;
  hasAttachment: boolean;
}): { temperature: number; maxTokens: number } {
  if (input.sentiment) return { temperature: 0.1, maxTokens: 120 };
  if (input.hasAttachment) return { temperature: 0.2, maxTokens: 1400 };
  if (input.mode === "chitchat") return { temperature: 0.45, maxTokens: 220 };
  if (input.style === "creative") return { temperature: 0.3, maxTokens: 700 };
  if (input.style === "strict" || input.confidence === "low" || input.confidence === "none") {
    return { temperature: 0.2, maxTokens: 650 };
  }
  return { temperature: 0.45, maxTokens: 700 };
}

export function knowledgeAnswerDirective(input: {
  style: ResponseStyle;
  mode: RetrievalMode;
  confidence: RetrievalConfidence;
  knowledgeExists: boolean;
  assistantName: string;
  websiteUrl?: string | null;
}): string {
  const name = input.assistantName.trim();
  const site = input.websiteUrl?.trim();
  const place = [
    name ? `You are here as ${name}.` : "You are here to help the person in this chat.",
    site ? `Their site is ${site}.` : "",
    "Read the conversation and answer the latest question the way a person on the team would. Use what they have already said. Do not start over, and do not say the same thing twice.",
  ]
    .filter(Boolean)
    .join(" ");

  if (input.mode === "chitchat") {
    return `\n\n${place} They are greeting or making small talk. Reply briefly and invite what they need. Do not recite company details.`;
  }

  if (!input.knowledgeExists) {
    return `\n\n${place} Nothing about this business has been uploaded yet. If they ask for products, prices, policies, or background, say that has not been added and offer a person from the team. Do not invent it.`;
  }

  if (input.confidence === "none") {
    return `\n\n${place} Nothing in the uploaded knowledge matches this question. Say you do not have that information. Do not guess prices, policies, hours, or product details. You can still talk naturally about what they just said.`;
  }

  const voice =
    input.style === "strict" || input.confidence === "low"
      ? "Stay close to the uploaded knowledge. If it does not answer them, say you do not have that information."
      : input.style === "creative"
        ? "Be warm. Business facts still have to match the uploaded knowledge, and you must not contradict it."
        : "Be polite and brief. Business facts come from the uploaded knowledge.";

  const faithful =
    "Do not add a number, time period, fee, or condition the uploaded knowledge does not state. If it says \"within 7 days\", do not say \"7 business days\" and do not add an approval step.";

  return `\n\n${place} ${voice} ${faithful}`;
}
