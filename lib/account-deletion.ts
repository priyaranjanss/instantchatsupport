import { unlink } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";
import { invalidateRagCache } from "@/lib/rag";

const UPLOAD_REF = /\/uploads\/([0-9]+-[a-z0-9]+\.[a-z0-9]+)/gi;

function collectUploadNames(values: unknown[], into: Set<string>) {
  for (const value of values) {
    if (value == null) continue;
    const text = typeof value === "string" ? value : JSON.stringify(value);
    for (const match of text.matchAll(UPLOAD_REF)) into.add(match[1]);
  }
}

async function removeUploads(names: Set<string>) {
  const dir = path.resolve(process.cwd(), "public", "uploads");
  await Promise.all(
    [...names].map(async (name) => {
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

  await prisma.$transaction(
    async (tx) => {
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
      await tx.loginAttempt.deleteMany({ where: { OR: [{ userId }, { email: user.email }] } });
      await tx.user.delete({ where: { id: userId } });

      if (user.organizationId) {
        const remainingMembers = await tx.user.count({ where: { organizationId: user.organizationId } });
        if (remainingMembers === 0) {
          await tx.organization.deleteMany({ where: { id: user.organizationId } });
        }
      }
    },
    { maxWait: 10_000, timeout: 60_000 }
  );

  chatbotIds.forEach(invalidateRagCache);
  await removeUploads(uploads);
  return true;
}
