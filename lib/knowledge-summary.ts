/** Same document identity the bot training page uses to group chunks into sources. */
export function knowledgeDocId(entry: {
  title?: string | null;
  metadata?: unknown;
}): string {
  const metadata = entry.metadata && typeof entry.metadata === "object" ? (entry.metadata as { docId?: unknown }) : null;
  if (typeof metadata?.docId === "string" && metadata.docId) return metadata.docId;
  const baseTitle = String(entry.title || "").replace(/\s*\(Part\s*\d+\/\d+\)/i, "").trim();
  return `doc_${baseTitle.toLowerCase().replace(/[^a-z0-9]/g, "_")}`;
}

export function countWords(content?: string | null): number {
  return content ? content.split(/\s+/).filter(Boolean).length : 0;
}

export type KnowledgeTotals = { sources: number; words: number; chunks: number };

/** Counts sources, chunks, and words from the stored rows. No cache. */
export function summarizeKnowledge(
  entries: Array<{ chatbotId: string; title?: string | null; content?: string | null; metadata?: unknown }>
): Record<string, KnowledgeTotals> {
  const buckets = new Map<string, { sources: Set<string>; words: number; chunks: number }>();
  for (const entry of entries) {
    let bucket = buckets.get(entry.chatbotId);
    if (!bucket) {
      bucket = { sources: new Set(), words: 0, chunks: 0 };
      buckets.set(entry.chatbotId, bucket);
    }
    bucket.sources.add(knowledgeDocId(entry));
    bucket.words += countWords(entry.content);
    bucket.chunks += 1;
  }
  return Object.fromEntries(
    Array.from(buckets, ([chatbotId, bucket]) => [
      chatbotId,
      { sources: bucket.sources.size, words: bucket.words, chunks: bucket.chunks },
    ])
  );
}
