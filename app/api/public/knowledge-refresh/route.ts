import { NextRequest, NextResponse } from "next/server";
import { after } from "next/server";
import { jsonError } from "@/lib/api-route";
import { takeRateLimit } from "@/lib/rate-limit";
import { loadSourceGroups, refreshSourceGroup } from "@/lib/knowledge-refresh.server";

/**
 * Called by the ICS WordPress plugin when a page or product is published or updated.
 *
 * It only re-reads a page that is already one of this chatbot's knowledge
 * sources, so it needs no secret: the worst a stranger can do is make us
 * re-read the owner's own public page, and that is rate limited.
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

  const groups = (await loadSourceGroups({ chatbotId, sourceUrl: { in: candidates } })).filter(
    (g) => Date.now() - g.checkedAt > MIN_GAP_MS
  );
  if (!groups.length) return NextResponse.json({ ok: true, queued: 0 });

  // Respond at once; WordPress should not wait for embeddings.
  after(async () => {
    for (const group of groups) await refreshSourceGroup(group);
  });
  return NextResponse.json({ ok: true, queued: groups.length });
}
