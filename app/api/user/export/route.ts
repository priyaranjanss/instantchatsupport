import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/middleware";
import { routeError } from "@/lib/api-route";

export const runtime = "nodejs";
export const maxDuration = 300;

const PAGE = 200;

/**
 * Download everything in the signed-in account, with no caps: chatbots and their
 * settings, the knowledge base, every chat with every message, leads, visitor
 * tickets, support tickets, workflows, payments, invoices and refunds.
 *
 * Streamed as one JSON document, a page of rows at a time, so a large account
 * never has to fit in memory. Passwords, tokens, store secrets and visitor
 * access hashes are left out.
 */
export async function GET(request: NextRequest) {
  try {
    const auth = await requireAuth(request);
    const userId = auth.userId;

    const [user, subscription, chatbots] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, email: true, name: true, role: true, createdAt: true, emailVerified: true },
      }),
      prisma.subscription.findUnique({
        where: { userId },
        select: {
          plan: true,
          status: true,
          billingCountry: true,
          billingState: true,
          billingAddress: true,
          gstin: true,
          tradeName: true,
          currentPeriodStart: true,
          currentPeriodEnd: true,
        },
      }),
      prisma.chatbot.findMany({
        where: { userId },
        select: {
          id: true,
          name: true,
          websiteUrl: true,
          welcomeMessage: true,
          primaryColor: true,
          position: true,
          aiEnabled: true,
          aiInstructions: true,
          mode: true,
          isActive: true,
          domains: true,
          appearanceSettings: true,
          responseStyle: true,
          woocommerceEnabled: true,
          woocommerceDomain: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
    ]);
    const chatbotIds = chatbots.map((chatbot) => chatbot.id);
    const encoder = new TextEncoder();

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const write = (text: string) => controller.enqueue(encoder.encode(text));
        const section = async <T extends { id: string }>(
          name: string,
          fetchPage: (cursor: string | null) => Promise<T[]>,
          last = false
        ) => {
          write(`  ${JSON.stringify(name)}: [`);
          let cursor: string | null = null;
          let first = true;
          for (;;) {
            const rows = await fetchPage(cursor);
            for (const row of rows) {
              write(`${first ? "\n" : ",\n"}    ${JSON.stringify(row)}`);
              first = false;
            }
            if (rows.length < PAGE) break;
            cursor = rows[rows.length - 1].id;
          }
          write(`${first ? "" : "\n  "}]${last ? "\n" : ",\n"}`);
        };
        type Page = { take: number; skip?: number; cursor?: { id: string }; orderBy: { id: "asc" } };
        const page = (cursor: string | null): Page =>
          cursor ? { take: PAGE, skip: 1, cursor: { id: cursor }, orderBy: { id: "asc" } } : { take: PAGE, orderBy: { id: "asc" } };

        try {
          write("{\n");
          write(`  "exportedAt": ${JSON.stringify(new Date().toISOString())},\n`);
          write(`  "user": ${JSON.stringify(user)},\n`);
          write(`  "subscription": ${JSON.stringify(subscription)},\n`);
          write(`  "chatbots": ${JSON.stringify(chatbots)},\n`);

          await section("knowledge", (cursor) =>
            prisma.knowledgeBase.findMany({ where: { chatbotId: { in: chatbotIds } }, ...page(cursor) })
          );
          await section("conversations", (cursor) =>
            prisma.conversation.findMany({
              where: { chatbotId: { in: chatbotIds } },
              ...page(cursor),
              select: {
                id: true,
                chatbotId: true,
                visitorName: true,
                visitorEmail: true,
                status: true,
                priority: true,
                isResolved: true,
                notes: true,
                rating: true,
                feedback: true,
                tags: true,
                createdAt: true,
                updatedAt: true,
                messages: {
                  orderBy: { createdAt: "asc" },
                  select: { id: true, sender: true, content: true, fileName: true, fileType: true, createdAt: true },
                },
              },
            })
          );
          await section("leads", (cursor) => prisma.lead.findMany({ where: { userId }, ...page(cursor) }));
          await section("visitorTickets", (cursor) =>
            prisma.chatbotTicket.findMany({
              where: { chatbotId: { in: chatbotIds } },
              ...page(cursor),
              omit: { accessTokenHash: true },
              include: { messages: { orderBy: { createdAt: "asc" } } },
            })
          );
          await section("supportTickets", (cursor) =>
            prisma.ticket.findMany({
              where: { userId },
              ...page(cursor),
              include: { messages: { where: { isInternal: false }, orderBy: { createdAt: "asc" } } },
            })
          );
          await section("workflows", (cursor) =>
            prisma.workflow.findMany({ where: { chatbotId: { in: chatbotIds } }, ...page(cursor) })
          );
          await section("payments", (cursor) => prisma.payment.findMany({ where: { userId }, ...page(cursor) }));
          await section("invoices", (cursor) => prisma.invoice.findMany({ where: { userId }, ...page(cursor) }));
          await section("refunds", (cursor) => prisma.refund.findMany({ where: { userId }, ...page(cursor) }), true);
          write("}\n");
          controller.close();
        } catch (error) {
          console.error("Data export stream error:", error);
          controller.error(error);
        }
      },
    });

    const day = new Date().toISOString().slice(0, 10);
    return new NextResponse(stream, {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="ics-data-export-${day}.json"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    return routeError("Data export error:", error, "Failed to export your data");
  }
}
