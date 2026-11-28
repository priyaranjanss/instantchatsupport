import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/middleware";
import { routeError } from "@/lib/api-route";
import { summarizeKnowledge } from "@/lib/knowledge-summary";

/** Source and word totals for every chatbot the account owns, read from the stored chunks. */
export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    const entries = await prisma.knowledgeBase.findMany({
      where: { chatbot: { userId: user.userId } },
      select: { chatbotId: true, title: true, content: true, metadata: true },
    });
    return NextResponse.json(summarizeKnowledge(entries), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return routeError("Knowledge overview error:", error, "Failed to load knowledge totals");
  }
}
