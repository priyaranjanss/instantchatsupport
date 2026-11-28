import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { bearerAuth, routeError } from "@/lib/api-route";
import { csvResponse, pdfResponse } from "@/lib/report-file";

/** Conversations in a date range, as CSV or a one-page PDF summary. */
export async function GET(request: NextRequest) {
  try {
    const user = await bearerAuth(request);
    if (user instanceof Response) return user;

    const params = request.nextUrl.searchParams;
    const parsed = parseInt(params.get("days") || "30", 10);
    const days = Number.isFinite(parsed) ? Math.min(365, Math.max(1, parsed)) : 30;
    const format = params.get("format") === "pdf" ? "pdf" : "csv";
    const end = new Date();
    const start = new Date();
    start.setDate(start.getDate() - days);

    const conversations = await prisma.conversation.findMany({
      where: { chatbot: { userId: user.userId }, createdAt: { gte: start, lte: end } },
      orderBy: { createdAt: "desc" },
      take: 1000,
      select: {
        id: true,
        status: true,
        visitorName: true,
        visitorEmail: true,
        createdAt: true,
        updatedAt: true,
        chatbot: { select: { name: true } },
        _count: { select: { messages: true } },
      },
    });

    const stamp = new Date().toISOString().slice(0, 10);
    const headers = ["Id", "Chatbot", "Visitor", "Email", "Status", "Messages", "Started", "Updated"];
    const rows = conversations.map((conversation) => [
      conversation.id,
      conversation.chatbot.name,
      conversation.visitorName || "",
      conversation.visitorEmail || "",
      conversation.status,
      conversation._count.messages,
      conversation.createdAt.toISOString(),
      conversation.updatedAt.toISOString(),
    ]);

    if (format === "pdf") {
      const lines = [
        "Instant Chat Support — conversations",
        `Last ${days} days · ${conversations.length} conversation${conversations.length === 1 ? "" : "s"}`,
        `From ${start.toISOString()} to ${end.toISOString()}`,
        "",
        ...conversations.slice(0, 30).map((conversation) =>
          `${conversation.createdAt.toISOString().slice(0, 10)}  ${conversation.status}  ${conversation.chatbot.name}  ${conversation.visitorName || conversation.visitorEmail || "Visitor"}  (${conversation._count.messages} messages)`
        ),
      ];
      if (conversations.length > 30) lines.push(`…and ${conversations.length - 30} more in the CSV.`);
      return pdfResponse(`conversations-${days}d-${stamp}.pdf`, lines);
    }

    return csvResponse(`conversations-${days}d-${stamp}.csv`, headers, rows);
  } catch (error) {
    return routeError("Conversation export error:", error, "Failed to export conversations");
  }
}
