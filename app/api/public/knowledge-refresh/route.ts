import { NextRequest, NextResponse } from "next/server";
import { after } from "next/server";
import { jsonError } from "@/lib/api-route";
import { takeRateLimit } from "@/lib/rate-limit";
import { createHash } from "crypto";
import { prisma } from "@/lib/prisma";
import { loadSourceGroups, refreshSourceGroup } from "@/lib/knowledge-refresh.server";
import { fetchWebPageText, ingestKnowledgeDocument } from "@/lib/knowledge-ingest.server";
import { invalidateRagCache } from "@/lib/rag";
import { isOnSite, normalizePageUrl, pageIsGone } from "@/lib/wp-sync";

/**
 * Called by the ICS WordPress plugin when a page or product is published or updated.
 *
 * It needs no secret, because it only ever reads the owner's own public pages:
 *  - publish: re-reads a page that is already a knowledge source. If it is not
 *    one, and the owner switched on "Add new pages", a page on the chatbot's own
 *    website is read and added.
 *  - unpublish: a source page is removed only if fetching it now returns 404/410.
 * Everything is rate limited per chatbot.
 */

const MIN_GAP_MS = 2 * 60 * 1000;

function variants(raw: string): string[] {
  try {
    const url = new URL(raw);
    url.hash = "";
    const base = url.toString();
    const trimmed = base.replace(/\/+$/, "");
    return Array.from(new Set([base, trimmed, `${trimmed}/`]));
  } catch {
    return [];
  }
}

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const chatbotId = typeof body.chatbotId === "string" ? body.chatbotId.trim() : "";
  const url = typeof body.url === "string" ? body.url.trim() : "";
  if (!chatbotId || !url || url.length > 2000) return jsonError("chatbotId and url are required", 400);

  const limited = await takeRateLimit(`knowledge-refresh:${chatbotId}`, 60, 60 * 60_000);
  if (!limited.ok) return jsonError("Too many refresh requests", 429);

  const candidates = variants(url);
  if (!candidates.length) return jsonError("Invalid url", 400);

  const event = body.event === "unpublish" ? "unpublish" : "publish";
  const allGroups = await loadSourceGroups({ chatbotId, sourceUrl: { in: candidates } });

  if (event === "unpublish") {
    if (!allGroups.length) return NextResponse.json({ ok: true, removed: 0 });
    after(async () => {
      for (const group of allGroups) {
        try {
          await fetchWebPageText(group.sourceUrl);
          // Still reachable (e.g. a redirect or a cached copy): keep it.
        } catch (error) {
          if (pageIsGone(error instanceof Error ? error.message : "")) {
            await prisma.knowledgeBase.deleteMany({ where: { id: { in: group.ids } } });
            invalidateRagCache(group.chatbotId);
          }
        }
      }
    });
    return NextResponse.json({ ok: true, checking: allGroups.length });
  }

  const groups = allGroups.filter((g) => Date.now() - g.checkedAt > MIN_GAP_MS);
  if (!allGroups.length) return addNewPage(chatbotId, url);
  if (!groups.length) return NextResponse.json({ ok: true, queued: 0 });

  // Respond at once; WordPress should not wait for embeddings.
  after(async () => {
    for (const group of groups) await refreshSourceGroup(group);
  });
  return NextResponse.json({ ok: true, queued: groups.length });
}

/** A newly published page, added only when the owner opted in and it is on their own site. */
async function addNewPage(chatbotId: string, rawUrl: string) {
  const pageUrl = normalizePageUrl(rawUrl);
  const chatbot = await prisma.chatbot.findFirst({
    where: { id: chatbotId, isActive: true },
    select: { syncNewPages: true, websiteUrl: true, domains: true },
  });
  if (!pageUrl || !chatbot?.syncNewPages) return NextResponse.json({ ok: true, queued: 0 });
  const sites = [chatbot.websiteUrl, ...((chatbot.domains as string[] | null) ?? [])];
  if (!isOnSite(pageUrl, sites)) return NextResponse.json({ ok: true, queued: 0 });

  const once = await takeRateLimit(`knowledge-add:${chatbotId}:${pageUrl}`, 1, MIN_GAP_MS);
  if (!once.ok) return NextResponse.json({ ok: true, queued: 0 });

  after(async () => {
    try {
      const page = await fetchWebPageText(pageUrl);
      if (page.text.trim().length < 50) return;
      const now = new Date().toISOString();
      await ingestKnowledgeDocument(chatbotId, {
        title: page.title || pageUrl,
        content: page.text,
        category: "Website",
        sourceUrl: pageUrl,
        sourceType: "web",
        metadata: {
          origin: "wordpress",
          source_hash: createHash("sha256").update(page.text).digest("hex").slice(0, 32),
          source_checked_at: now,
        },
      });
      invalidateRagCache(chatbotId);
    } catch (error) {
      console.error(`[knowledge-refresh] could not add ${pageUrl}:`, error instanceof Error ? error.message : error);
    }
  });
  return NextResponse.json({ ok: true, queued: 1, added: true });
}
