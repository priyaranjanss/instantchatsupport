import { prisma } from "@/lib/prisma";
import { questionKey } from "@/lib/answer-sources";

/**
 * Queues a visitor question the knowledge base could not answer, for the owner
 * to answer once in the dashboard. Repeats raise the count on the same row; a
 * question that was answered but is still not answered well is reopened.
 * Never throws.
 */
export async function recordUnanswered(chatbotId: string, conversationId: string | null, question: string): Promise<void> {
  const text = question.trim().slice(0, 500);
  const key = questionKey(text);
  if (key.length < 4) return;
  try {
    await prisma.unansweredQuestion.upsert({
      where: { chatbotId_key: { chatbotId, key } },
      create: { chatbotId, key, question: text, conversationId },
      update: { count: { increment: 1 }, lastAskedAt: new Date(), conversationId, status: "OPEN" },
    });
  } catch (error) {
    console.error("Could not queue unanswered question:", error);
  }
}
