import { prisma } from "@/lib/prisma";
import { ingestKnowledgeDocument } from "@/lib/knowledge-ingest.server";
import { questionKey } from "@/lib/answer-sources";

export const TAUGHT_CATEGORY = "Answers from your team";

/**
 * Adds a question and its answer to the chatbot's knowledge base, so the bot
 * gives that answer next time, and closes the matching unanswered question.
 */
export async function teachAnswer(options: {
  chatbotId: string;
  question: string;
  answer: string;
  origin: "inbox" | "unanswered";
  conversationId?: string | null;
}): Promise<{ entryId: string }> {
  const question = options.question.replace(/\s+/g, " ").trim().slice(0, 300);
  const answer = options.answer.trim().slice(0, 4000);
  const title = question.length > 90 ? `${question.slice(0, 87)}…` : question;
  const { entries } = await ingestKnowledgeDocument(options.chatbotId, {
    title: title || "Answer from your team",
    content: `Question: ${question}\n\nAnswer: ${answer}`,
    category: TAUGHT_CATEGORY,
    sourceType: "text",
    metadata: { origin: options.origin, conversationId: options.conversationId ?? null },
  });
  const entryId = String(entries[0]?.id ?? "");

  const key = questionKey(question);
  if (key.length >= 4) {
    await prisma.unansweredQuestion
      .updateMany({
        where: { chatbotId: options.chatbotId, key, status: "OPEN" },
        data: { status: "ANSWERED", answeredEntryId: entryId },
      })
      .catch(() => null);
  }
  return { entryId };
}
