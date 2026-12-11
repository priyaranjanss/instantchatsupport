import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/middleware";
import { jsonError, routeError } from "@/lib/api-route";
import { KnowledgeIngestError } from "@/lib/knowledge-ingest.server";
import { teachAnswer } from "@/lib/teach.server";

/**
 * One-tap fix: makes a team reply, or an answer typed for a queued question, one
 * of the bot's answers.
 * Body, either:
 *   { messageId }                  an AGENT reply in this chatbot's inbox; the
 *                                  visitor message before it is the question
 *   { unansweredId, answer }       an answer to a queued unanswered question
 */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await requireAuth(request);
    const chatbot = await prisma.chatbot.findFirst({ where: { id, userId: user.userId }, select: { id: true } });
    if (!chatbot) return jsonError("Chatbot not found", 404);
    const body = await request.json().catch(() => ({}));

    if (typeof body?.messageId === "string") {
      const reply = await prisma.message.findUnique({
        where: { id: body.messageId },
        include: { conversation: { select: { id: true, chatbotId: true } } },
      });
      if (!reply || reply.conversation.chatbotId !== id || reply.sender !== "AGENT") {
        return jsonError("Reply not found", 404);
      }
      if (reply.taughtAt) return NextResponse.json({ success: true, alreadySaved: true });
      if (!reply.content.trim()) return jsonError("That reply has no text to save", 400);

      const question = await prisma.message.findFirst({
        where: { conversationId: reply.conversationId, sender: "USER", createdAt: { lt: reply.createdAt } },
        orderBy: { createdAt: "desc" },
      });
      if (!question?.content.trim()) return jsonError("No visitor question before this reply", 400);

      const { entryId } = await teachAnswer({
        chatbotId: id,
        question: question.content,
        answer: reply.content,
        origin: "inbox",
        conversationId: reply.conversationId,
      });
      await prisma.message.update({ where: { id: reply.id }, data: { taughtAt: new Date() } });
      return NextResponse.json({ success: true, entryId });
    }

    if (typeof body?.unansweredId === "string") {
      const answer = typeof body.answer === "string" ? body.answer.trim() : "";
      if (answer.length < 2) return jsonError("Type an answer first", 400);
      const queued = await prisma.unansweredQuestion.findUnique({ where: { id: body.unansweredId } });
      if (!queued || queued.chatbotId !== id) return jsonError("Question not found", 404);
      const { entryId } = await teachAnswer({
        chatbotId: id,
        question: queued.question,
        answer,
        origin: "unanswered",
        conversationId: queued.conversationId,
      });
      await prisma.unansweredQuestion.update({
        where: { id: queued.id },
        data: { status: "ANSWERED", answeredEntryId: entryId },
      });
      return NextResponse.json({ success: true, entryId });
    }

    return jsonError("Nothing to save", 400);
  } catch (error) {
    if (error instanceof KnowledgeIngestError) return jsonError(error.message, error.status);
    return routeError("Teach answer error:", error, "Failed to save the answer");
  }
}
