import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/middleware";

function hasEmbedding(embedding: number[] | null | undefined): boolean {
  return Array.isArray(embedding) && embedding.length > 0;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await requireAuth(request);
    const { searchParams } = new URL(request.url);
    const days = parseInt(searchParams.get("days") || "30");

    const chatbot = await prisma.chatbot.findFirst({
      where: {
        id: id,
        userId: user.userId,
      },
    });

    if (!chatbot) {
      return NextResponse.json(
        { error: "Chatbot not found" },
        { status: 404 }
      );
    }

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const totalEntries = await prisma.knowledgeBase.count({
      where: { chatbotId: id },
    });

    const activeEntries = await prisma.knowledgeBase.count({
      where: { chatbotId: id, isActive: true },
    });

    const knowledgeEntries = await prisma.knowledgeBase.findMany({
      where: { chatbotId: id },
      select: {
        embedding: true,
        metadata: true,
      },
    });

    const withEmbeddings = knowledgeEntries.filter((entry) => hasEmbedding(entry.embedding)).length;

    const conversations = await prisma.conversation.count({
      where: {
        chatbotId: id,
        createdAt: { gte: startDate },
      },
    });

    const messages = await prisma.message.count({
      where: {
        conversation: { chatbotId: id },
        createdAt: { gte: startDate },
        sender: "BOT",
      },
    });

    const modelCounts = new Map<string, number>();
    for (const entry of knowledgeEntries) {
      const model = (entry.metadata as any)?.embedding_model;
      if (typeof model === "string" && model.length > 0) {
        modelCounts.set(model, (modelCounts.get(model) || 0) + 1);
      }
    }

    const recentlyUpdated = await prisma.knowledgeBase.findMany({
      where: { chatbotId: id },
      orderBy: { updatedAt: "desc" },
      take: 5,
      select: {
        id: true,
        title: true,
        updatedAt: true,
        metadata: true,
      },
    });

    const categoryStats = await prisma.knowledgeBase.groupBy({
      by: ["category"],
      where: { chatbotId: id, isActive: true },
      _count: true,
    });

    return NextResponse.json({
      overview: {
        totalEntries,
        activeEntries,
        withEmbeddings,
        withoutEmbeddings: totalEntries - withEmbeddings,
        embeddingCoverage: totalEntries > 0 ? Math.round((withEmbeddings / totalEntries) * 100) : 0,
      },
      usage: {
        conversations,
        botMessages: messages,
        period: `Last ${days} days`,
      },
      embeddings: {
        models: Array.from(modelCounts.entries()).map(([model, count]) => ({
          model,
          count,
        })),
      },
      categories: categoryStats.map((c) => ({
        category: c.category || "Uncategorized",
        count: c._count,
      })),
      recentlyUpdated: recentlyUpdated.map((entry) => ({
        id: entry.id,
        title: entry.title,
        updatedAt: entry.updatedAt,
        hasEmbedding: !!(entry.metadata as any)?.embedding_model,
        embeddingModel: (entry.metadata as any)?.embedding_model || null,
      })),
    });
  } catch (error: any) {
    console.error("[Knowledge Base Analytics] Error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to get analytics" },
      { status: error.message === "Unauthorized" ? 401 : 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { entryIds, query, similarityScores } = body;

    console.log(`[Knowledge Usage] Chatbot: ${id}, Entries used: ${entryIds?.length || 0}`);
    console.log(`[Knowledge Usage] Query: "${query?.substring(0, 100)}..."`);
    console.log(`[Knowledge Usage] Avg similarity: ${similarityScores ?
      (similarityScores.reduce((a: number, b: number) => a + b, 0) / similarityScores.length).toFixed(2) :
      "N/A"}`);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("[Knowledge Usage Tracking] Error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to track usage" },
      { status: 500 }
    );
  }
}
