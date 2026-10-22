import { unlink } from "fs/promises";
import path from "path";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { invalidateRagCache } from "@/lib/rag";
import { getUploadDir } from "@/lib/upload-sign";
import { isTransactionNotSupported } from "@/lib/mongo-capability";

// Matches canonical (/uploads/x) and signed (/api/uploads/x?...) references.
const UPLOAD_REF = /\/uploads\/([0-9]+-[a-z0-9]+\.[a-z0-9]+)/gi;

function collectUploadNames(values: unknown[], into: Set<string>) {
  for (const value of values) {
    if (value == null) continue;
    const text = typeof value === "string" ? value : JSON.stringify(value);
    for (const match of text.matchAll(UPLOAD_REF)) into.add(match[1]);
  }
}

// Another account may still reference the same file; never delete those.
async function referencedElsewhere(names: Set<string>) {
  const referenced = new Set<string>();
  if (names.size === 0) return referenced;
  const urls = [...names].map((name) => ({ fileUrl: { contains: `/uploads/${name}` } }));

  const [messages, ticketMessages, settings, chatbots, tickets] = await Promise.all([
    prisma.message.findMany({ where: { OR: urls }, select: { fileUrl: true } }),
    prisma.ticketMessage.findMany({ where: { OR: urls }, select: { fileUrl: true } }),
    prisma.siteSettings.findMany({ select: { logoUrl: true, faviconUrl: true } }),
    prisma.chatbot.findMany({ select: { appearanceSettings: true } }),
    prisma.ticket.findMany({ select: { attachments: true } }),
  ]);

  collectUploadNames(
    [
      ...messages.map((m) => m.fileUrl),
      ...ticketMessages.map((m) => m.fileUrl),
      ...settings.flatMap((s) => [s.logoUrl, s.faviconUrl]),
      ...chatbots.map((c) => c.appearanceSettings),
      ...tickets.map((t) => t.attachments),
    ],
    referenced
  );
  return referenced;
}

async function removeUploads(names: Set<string>) {
  const keep = await referencedElsewhere(names);
  const dir = getUploadDir();
  await Promise.all(
    [...names].filter((name) => !keep.has(name)).map(async (name) => {
      try {
        await unlink(path.join(dir, name));
      } catch (error: any) {
        if (error?.code !== "ENOENT") {
          console.warn(`[Account deletion] Could not remove upload ${name}:`, error?.message || error);
        }
      }
    })
  );
}

// Explicit leaf→root deletes: Prisma's emulated cascades on MongoDB miss plain-id refs like Notification.ticketId.
export async function deleteUserAccount(userId: string): Promise<boolean> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true, organizationId: true },
  });
  if (!user) return false;

  const uploads = new Set<string>();
  let chatbotIds: string[] = [];

  const runDeletion = async (tx: Prisma.TransactionClient) => {
      const chatbots = await tx.chatbot.findMany({
        where: { userId },
        select: { id: true, appearanceSettings: true },
      });
      chatbotIds = chatbots.map((c) => c.id);
      collectUploadNames(chatbots.map((c) => c.appearanceSettings), uploads);

      const ownedByChatbot = { chatbotId: { in: chatbotIds } };
      const [conversations, chatbotTickets, tickets, leads, workflows] = await Promise.all([
        tx.conversation.findMany({ where: ownedByChatbot, select: { id: true } }),
        tx.chatbotTicket.findMany({ where: ownedByChatbot, select: { id: true } }),
        tx.ticket.findMany({ where: { userId }, select: { id: true, attachments: true } }),
        tx.lead.findMany({ where: { OR: [{ userId }, ownedByChatbot] }, select: { id: true } }),
        tx.workflow.findMany({ where: { OR: [{ userId }, ownedByChatbot] }, select: { id: true } }),
      ]);
      const conversationIds = conversations.map((c) => c.id);
      const chatbotTicketIds = chatbotTickets.map((t) => t.id);
      const ticketIds = tickets.map((t) => t.id);
      const leadIds = leads.map((l) => l.id);
      const workflowIds = workflows.map((w) => w.id);

      const [messageFiles, ticketMessageFiles] = await Promise.all([
        tx.message.findMany({ where: { conversationId: { in: conversationIds } }, select: { fileUrl: true } }),
        tx.ticketMessage.findMany({ where: { ticketId: { in: ticketIds } }, select: { fileUrl: true } }),
      ]);
      collectUploadNames(tickets.map((t) => t.attachments), uploads);
      collectUploadNames(messageFiles.map((m) => m.fileUrl), uploads);
      collectUploadNames(ticketMessageFiles.map((m) => m.fileUrl), uploads);

      // Includes other users' (e.g. super-admin) notifications that point at this account's data.
      await tx.notification.deleteMany({
        where: {
          OR: [
            { userId },
            { leadId: { in: leadIds } },
            { conversationId: { in: conversationIds } },
            { ticketId: { in: [...ticketIds, ...chatbotTicketIds] } },
          ],
        },
      });

      await tx.workflowExecution.deleteMany({ where: { workflowId: { in: workflowIds } } });
      await tx.workflow.deleteMany({ where: { id: { in: workflowIds } } });
      await tx.lead.deleteMany({ where: { id: { in: leadIds } } });
      await tx.message.deleteMany({ where: { conversationId: { in: conversationIds } } });
      await tx.conversation.deleteMany({ where: { id: { in: conversationIds } } });
      await tx.chatbotTicketMessage.deleteMany({ where: { ticketId: { in: chatbotTicketIds } } });
      await tx.chatbotTicket.deleteMany({ where: { id: { in: chatbotTicketIds } } });
      await tx.knowledgeBase.deleteMany({ where: ownedByChatbot });
      await tx.chatbot.deleteMany({ where: { id: { in: chatbotIds } } });
      await tx.ticketMessage.deleteMany({ where: { ticketId: { in: ticketIds } } });
      await tx.ticket.deleteMany({ where: { id: { in: ticketIds } } });

      // Records owned by other accounts stay, but lose their link to this user.
      await tx.conversation.updateMany({ where: { assignedAgentId: userId }, data: { assignedAgentId: null } });
      await tx.ticket.updateMany({ where: { assignedToId: userId }, data: { assignedToId: null } });

      await tx.subscription.deleteMany({ where: { userId } });
      await tx.paymentSession.deleteMany({ where: { userId } });
      // Indian tax retention: payment records survive deletion, anonymized.
      await tx.payment.updateMany({ where: { userId }, data: { userId: null } });
      await tx.loginAttempt.deleteMany({ where: { OR: [{ userId }, { email: user.email }] } });
      await tx.user.delete({ where: { id: userId } });

      if (user.organizationId) {
        const remainingMembers = await tx.user.count({ where: { organizationId: user.organizationId } });
        if (remainingMembers === 0) {
          await tx.organization.deleteMany({ where: { id: user.organizationId } });
        }
      }
  };

  try {
    await prisma.$transaction(runDeletion, { maxWait: 10_000, timeout: 60_000 });
  } catch (error) {
    if (!isTransactionNotSupported(error)) throw error;
    console.warn(
      "[Account deletion] MongoDB transactions unavailable (standalone server); running deletes sequentially without atomicity."
    );
    await runDeletion(prisma);
  }

  chatbotIds.forEach(invalidateRagCache);
  await removeUploads(uploads);
  return true;
}
