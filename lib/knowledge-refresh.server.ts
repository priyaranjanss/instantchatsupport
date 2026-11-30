import { createHash } from "crypto";
import { prisma } from "@/lib/prisma";
import { fetchWebPageText, ingestKnowledgeDocument } from "@/lib/knowledge-ingest.server";
import { invalidateRagCache } from "@/lib/rag";

/**
 * Re-reads knowledge sources that were added from a web page and rebuilds their
 * passages when the page text changed. Used by the daily cron and by the
 * WordPress plugin's "page published" ping.
 */

function textHash(text: string) {
  return createHash("sha256").update(text).digest("hex").slice(0, 32);
}

export type SourceGroup = {
  chatbotId: string;
  sourceUrl: string;
  docId: string | null;
  title: string;
  category: string | null;
  checkedAt: number;
  ids: string[];
  sourceHash: string | null;
};


/** Groups knowledge rows into one entry per imported page (chunks share a docId). */
export async function loadSourceGroups(where: { chatbotId?: string; sourceUrl?: string | { in: string[] } } = {}) {
  const rows = await prisma.knowledgeBase.findMany({
    where: { sourceUrl: where.sourceUrl ?? { not: null }, ...(where.chatbotId ? { chatbotId: where.chatbotId } : {}), chatbot: { isActive: true } },
    select: { id: true, chatbotId: true, sourceUrl: true, title: true, category: true, updatedAt: true, metadata: true },
  });

  const groups = new Map<string, SourceGroup>();
  for (const row of rows) {
    const meta = (row.metadata as Record<string, any> | null) || {};
    const docId = typeof meta.docId === "string" ? meta.docId : null;
    const key = `${row.chatbotId}|${row.sourceUrl}|${docId ?? ""}`;
    const checkedAt = Date.parse(meta.source_checked_at || "") || row.updatedAt.getTime();
    const group = groups.get(key);
    if (group) {
      group.ids.push(row.id);
      group.checkedAt = Math.min(group.checkedAt, checkedAt);
    } else {
      groups.set(key, {
        chatbotId: row.chatbotId,
        sourceUrl: row.sourceUrl!,
        docId,
        title: typeof meta.parentTitle === "string" ? meta.parentTitle : row.title.replace(/ \(Part \d+\/\d+\)$/, ""),
        category: row.category,
        checkedAt,
        ids: [row.id],
        sourceHash: typeof meta.source_hash === "string" ? meta.source_hash : null,
      });
    }
  }
  return [...groups.values()];
}

export async function refreshSourceGroup(group: SourceGroup): Promise<"updated" | "unchanged" | "failed"> {
  const checkedAtIso = new Date().toISOString();
  try {
    const page = await fetchWebPageText(group.sourceUrl);
    const hash = textHash(page.text);

    if (group.sourceHash === hash) {
      await markChecked(group.ids, { source_checked_at: checkedAtIso, source_error: null });
      return "unchanged";
    }

    // Pages added before hashing have no stored hash: record it, rebuild only on a real change.
    if (!group.sourceHash) {
      const current = await prisma.knowledgeBase.findMany({
        where: { id: { in: group.ids } },
        orderBy: { chunkIndex: "asc" },
        select: { content: true },
      });
      const stored = current.map((c) => c.content).join(" ").replace(/\s+/g, " ").trim();
      const fresh = page.text.replace(/\s+/g, " ").trim();
      if (stored && fresh.includes(stored.slice(0, 400)) && Math.abs(stored.length - fresh.length) < 50) {
        await markChecked(group.ids, { source_checked_at: checkedAtIso, source_hash: hash, source_error: null });
        return "unchanged";
      }
    }

    const { entries } = await ingestKnowledgeDocument(group.chatbotId, {
      title: group.title,
      content: page.text,
      category: group.category,
      sourceUrl: group.sourceUrl,
      sourceType: "web",
      docId: group.docId || undefined,
      metadata: { source_hash: hash, source_checked_at: checkedAtIso, auto_refreshed_at: checkedAtIso },
    });
    if (entries.length === 0) return "failed";
    await prisma.knowledgeBase.deleteMany({ where: { id: { in: group.ids } } });
    invalidateRagCache(group.chatbotId);
    return "updated";
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not refresh this page";
    console.error(`[refresh-knowledge] ${group.sourceUrl}:`, message);
    await markChecked(group.ids, { source_checked_at: checkedAtIso, source_error: message.slice(0, 200) }).catch(() => {});
    return "failed";
  }
}

async function markChecked(ids: string[], patch: Record<string, unknown>) {
  const rows = await prisma.knowledgeBase.findMany({ where: { id: { in: ids } }, select: { id: true, metadata: true } });
  await Promise.all(
    rows.map((row) =>
      prisma.knowledgeBase.update({
        where: { id: row.id },
        data: { metadata: { ...((row.metadata as Record<string, unknown>) || {}), ...patch } as any },
      })
    )
  );
}
