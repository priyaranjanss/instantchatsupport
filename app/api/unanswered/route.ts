import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/middleware";
import { jsonError, routeError } from "@/lib/api-route";

/** Open questions the bot could not answer, most asked first. Optional ?chatbotId=. */
export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    const chatbotId = request.nextUrl.searchParams.get("chatbotId");
    const chatbots = await prisma.chatbot.findMany({
      where: { userId: user.userId, ...(chatbotId ? { id: chatbotId } : {}) },
      select: { id: true, name: true },
    });
    const names = new Map(chatbots.map((c) => [c.id, c.name]));
    const questions = await prisma.unansweredQuestion.findMany({
      where: { chatbotId: { in: chatbots.map((c) => c.id) }, status: "OPEN" },
      orderBy: [{ count: "desc" }, { lastAskedAt: "desc" }],
      take: 200,
    });
    return NextResponse.json({
      questions: questions.map((q) => ({ ...q, chatbotName: names.get(q.chatbotId) ?? "" })),
    });
  } catch (error) {
    return routeError("Unanswered list error:", error, "Failed to load unanswered questions");
  }
}

/** Dismiss a question (not something the bot should answer). Body: { id }. */
export async function PATCH(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    const body = await request.json().catch(() => ({}));
    const id = typeof body?.id === "string" ? body.id : "";
    const question = id ? await prisma.unansweredQuestion.findUnique({ where: { id } }) : null;
    if (!question) return jsonError("Question not found", 404);
    const owned = await prisma.chatbot.count({ where: { id: question.chatbotId, userId: user.userId } });
    if (!owned) return jsonError("Question not found", 404);
    await prisma.unansweredQuestion.update({ where: { id }, data: { status: "DISMISSED" } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return routeError("Unanswered dismiss error:", error, "Failed to dismiss the question");
  }
}
