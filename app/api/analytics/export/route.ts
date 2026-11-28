import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { bearerAuth, routeError } from "@/lib/api-route";
import { csvResponse, pdfResponse } from "@/lib/report-file";

function range(days: number) {
  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - days);
  return { start, end };
}

/** Usage and analytics totals for a date range, as CSV or a one-page PDF. */
export async function GET(request: NextRequest) {
  try {
    const user = await bearerAuth(request);
    if (user instanceof Response) return user;

    const params = request.nextUrl.searchParams;
    const parsed = parseInt(params.get("days") || "30", 10);
    const days = Number.isFinite(parsed) ? Math.min(365, Math.max(1, parsed)) : 30;
    const format = params.get("format") === "pdf" ? "pdf" : "csv";
    const { start, end } = range(days);

    const chatbots = await prisma.chatbot.findMany({
      where: { userId: user.userId },
      select: { id: true, name: true },
    });
    const ids = chatbots.map((bot) => bot.id);
    const where = {
      createdAt: { gte: start, lte: end },
      conversation: { chatbotId: { in: ids } },
    };
    const [messages, conversations] = ids.length
      ? await Promise.all([
          prisma.message.count({ where }),
          prisma.conversation.count({ where: { chatbotId: { in: ids }, createdAt: { gte: start, lte: end } } }),
        ])
      : [0, 0];

    const stamp = new Date().toISOString().slice(0, 10);
    const rows = [
      ["Period days", days],
      ["From", start.toISOString()],
      ["To", end.toISOString()],
      ["Messages", messages],
      ["Conversations started", conversations],
      ["Chatbots", chatbots.length],
    ];

    if (format === "pdf") {
      return pdfResponse(`usage-${days}d-${stamp}.pdf`, [
        "Instant Chat Support — usage",
        `Range: last ${days} days`,
        `From ${start.toISOString()}`,
        `To ${end.toISOString()}`,
        `Messages: ${messages}`,
        `Conversations started: ${conversations}`,
        `Chatbots: ${chatbots.length}`,
      ]);
    }

    return csvResponse(`usage-${days}d-${stamp}.csv`, ["Metric", "Value"], rows);
  } catch (error) {
    return routeError("Analytics export error:", error, "Failed to export analytics");
  }
}
