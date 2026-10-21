import { prisma } from "@/lib/prisma";
import { createQueryEmbedding, cosineSimilarity } from "@/lib/embeddings";
import { getEmbeddingConfig } from "@/lib/ai-config";
import { stripPartSuffix } from "@/lib/knowledge-text";

export interface RAGResult {
  id: string;
  title: string;
  content: string;
  category: string | null;
  similarity: number;
  chunkIndex: number | null;
  metadata: any;
}

type KnowledgeRow = {
  id: string;
  title: string;
  content: string;
  category: string | null;
  chunkIndex: number | null;
  metadata: any;
  embedding: number[];
  titleStems: Set<string>;
  contentStems: Set<string>;
};

type RetrieveOptions = {
  topK?: number;
  minScore?: number;
  expandNeighbors?: boolean;
  history?: Array<{ role?: string; content?: string }>;
};

const MAX_INDEX_ENTRIES = 2500;
const LOAD_BATCH = 400;
const CANDIDATE_POOL = 30;
const MAX_NEIGHBORS = 6;

type CacheEntry = { entries: KnowledgeRow[]; docFreq: Map<string, number>; signature: string };

// Next.js bundles route handlers separately, so module-level state is not shared between
// the knowledge routes (which invalidate) and the chat route (which reads).
const globalForRag = globalThis as unknown as { ragCache?: Map<string, CacheEntry> };
const ragCache = (globalForRag.ragCache ??= new Map<string, CacheEntry>());

export function invalidateRagCache(chatbotId: string) {
  ragCache.delete(chatbotId);
}

export function invalidateAllRagCache() {
  ragCache.clear();
}

const STOPWORDS = new Set([
  "the", "a", "an", "and", "or", "but", "is", "are", "was", "were", "be", "been",
  "being", "to", "of", "in", "for", "on", "with", "at", "by", "from", "as", "that",
  "this", "it", "its", "you", "your", "we", "our", "i", "me", "my", "do", "does",
  "did", "can", "could", "would", "should", "what", "which", "who", "how", "when",
  "where", "why", "please", "tell", "about", "need", "want", "get", "has", "have",
  "had", "not", "no", "yes", "just", "also", "any", "some", "than", "then", "there",
  "hi", "hello", "hey", "thanks", "thank", "ok", "okay", "will", "am", "us", "they",
  "them", "their", "if", "so", "too", "very", "much", "many", "more", "here",
]);

function hasEmbedding(embedding: number[] | null | undefined): embedding is number[] {
  return Array.isArray(embedding) && embedding.length > 0;
}

function safeCosine(a: number[], b: number[]): number {
  try {
    if (!hasEmbedding(a) || !hasEmbedding(b) || a.length !== b.length) return 0;
    const value = cosineSimilarity(a, b);
    return Number.isFinite(value) ? value : 0;
  } catch {
    return 0;
  }
}

function stem(word: string): string {
  let w = word;
  if (w.length > 5 && w.endsWith("ing")) w = w.slice(0, -3);
  else if (w.length > 4 && w.endsWith("ies")) w = `${w.slice(0, -3)}y`;
  else if (w.length > 4 && w.endsWith("ed")) w = w.slice(0, -2);
  else if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) w = w.slice(0, -1);
  if (w.length > 4 && w.endsWith("e")) w = w.slice(0, -1);
  return w;
}

function stems(text: string): string[] {
  return (text || "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((word) => word.length > 1 && !STOPWORDS.has(word))
    .map(stem);
}

function lexicalScore(
  queryLower: string,
  queryStems: string[],
  entry: KnowledgeRow,
  docFreq: Map<string, number>,
  totalDocs: number
): number {
  if (queryStems.length === 0) return 0;

  let totalWeight = 0;
  let titleWeight = 0;
  let contentWeight = 0;
  for (const term of queryStems) {
    const weight = Math.log(1 + totalDocs / (1 + (docFreq.get(term) || 0)));
    totalWeight += weight;
    if (entry.titleStems.has(term)) titleWeight += weight;
    if (entry.contentStems.has(term)) contentWeight += weight;
  }

  const phraseBonus =
    queryLower.length > 5 &&
    (entry.title.toLowerCase().includes(queryLower) || entry.content.toLowerCase().includes(queryLower))
      ? 0.22
      : 0;

  return Math.min(1, (titleWeight / totalWeight) * 0.35 + (contentWeight / totalWeight) * 0.65 + phraseBonus);
}

const FOLLOW_UP_START = /^(what about|how about|and\b|also\b|but\b|same\b|that\b|those\b|these\b|it\b|this\b|they\b|ok\b|okay\b|so\b)/i;
const ANAPHORA = /\b(it|its|that|this|those|these|they|them|there|one|ones)\b/i;

function contextualQuery(
  query: string,
  history?: Array<{ role?: string; content?: string }>
): string | null {
  if (!history || history.length === 0) return null;

  const wordCount = query.split(/\s+/).filter(Boolean).length;
  const isFollowUp =
    FOLLOW_UP_START.test(query) || wordCount <= 3 || (wordCount <= 10 && ANAPHORA.test(query));
  if (!isFollowUp) return null;

  const previousUser = [...history]
    .reverse()
    .find((item) => item.role === "user" && typeof item.content === "string" && item.content.trim());
  if (!previousUser?.content) return null;

  const previous = previousUser.content.trim().slice(0, 280);
  if (previous.toLowerCase() === query.toLowerCase()) return null;
  return `${previous}\n${query}`.slice(0, 500);
}

async function knowledgeSignature(chatbotId: string): Promise<string> {
  const [count, latest] = await Promise.all([
    prisma.knowledgeBase.count({ where: { chatbotId, isActive: true } }),
    prisma.knowledgeBase.findFirst({
      where: { chatbotId, isActive: true },
      orderBy: { updatedAt: "desc" },
      select: { updatedAt: true },
    }),
  ]);
  return `${count}:${latest?.updatedAt ? new Date(latest.updatedAt).getTime() : 0}`;
}

async function loadKnowledgeEntries(chatbotId: string): Promise<CacheEntry> {
  const signature = await knowledgeSignature(chatbotId);
  const cached = ragCache.get(chatbotId);
  if (cached && cached.signature === signature) {
    return cached;
  }

  const entries: KnowledgeRow[] = [];

  for (let skip = 0; skip < MAX_INDEX_ENTRIES; skip += LOAD_BATCH) {
    const batch = await prisma.knowledgeBase.findMany({
      where: { chatbotId, isActive: true },
      select: {
        id: true,
        title: true,
        content: true,
        category: true,
        chunkIndex: true,
        metadata: true,
        embedding: true,
      },
      orderBy: { id: "asc" },
      skip,
      take: LOAD_BATCH,
    });

    entries.push(
      ...batch.map((entry) => ({
        ...entry,
        embedding: Array.isArray(entry.embedding) ? entry.embedding : [],
        titleStems: new Set(stems(`${stripPartSuffix(entry.title)} ${(entry.metadata as any)?.heading || ""}`)),
        contentStems: new Set(stems(entry.content)),
      }))
    );

    if (batch.length < LOAD_BATCH) break;
  }

  const docFreq = new Map<string, number>();
  for (const entry of entries) {
    for (const term of new Set([...entry.titleStems, ...entry.contentStems])) {
      docFreq.set(term, (docFreq.get(term) || 0) + 1);
    }
  }

  const loaded = { entries, docFreq, signature };
  ragCache.set(chatbotId, loaded);
  return loaded;
}

function toResult(
  entry: KnowledgeRow,
  similarity: number
): RAGResult {
  return {
    id: entry.id,
    title: entry.title,
    content: entry.content,
    category: entry.category,
    chunkIndex: entry.chunkIndex,
    metadata: entry.metadata,
    similarity,
  };
}

function mmrSelect(
  scored: Array<{ entry: KnowledgeRow; score: number; semantic: number }>,
  topK: number,
  lambda = 0.78
): Array<{ entry: KnowledgeRow; score: number }> {
  const remaining = [...scored];
  const selected: Array<{ entry: KnowledgeRow; score: number; semantic: number }> = [];

  while (selected.length < topK && remaining.length > 0) {
    let bestIndex = 0;
    let bestScore = Number.NEGATIVE_INFINITY;

    for (let i = 0; i < remaining.length; i++) {
      const candidate = remaining[i];
      let redundancy = 0;
      for (const chosen of selected) {
        if (hasEmbedding(candidate.entry.embedding) && hasEmbedding(chosen.entry.embedding)) {
          redundancy = Math.max(
            redundancy,
            safeCosine(candidate.entry.embedding, chosen.entry.embedding)
          );
        } else if (candidate.entry.metadata?.docId && candidate.entry.metadata.docId === chosen.entry.metadata?.docId) {
          redundancy = Math.max(redundancy, 0.55);
        }
      }
      const mmrScore = lambda * candidate.score - (1 - lambda) * redundancy;
      if (mmrScore > bestScore) {
        bestScore = mmrScore;
        bestIndex = i;
      }
    }

    selected.push(remaining.splice(bestIndex, 1)[0]);
  }

  return selected.map((item) => ({ entry: item.entry, score: item.score }));
}

function expandWithNeighbors(
  selected: RAGResult[],
  allEntries: KnowledgeRow[],
  maxExtra: number
): RAGResult[] {
  const selectedIds = new Set(selected.map((item) => item.id));
  const extras: RAGResult[] = [];

  for (const result of selected) {
    const docId = result.metadata?.docId;
    const index = result.chunkIndex;
    if (typeof index !== "number") continue;

    for (const neighborIndex of [index - 1, index + 1]) {
      if (extras.length >= maxExtra) break;
      const neighbor = allEntries.find((entry) => {
        if (entry.chunkIndex !== neighborIndex || selectedIds.has(entry.id)) return false;
        if (docId) return entry.metadata?.docId === docId;
        return stripPartSuffix(entry.title) === stripPartSuffix(result.title);
      });
      if (!neighbor) continue;
      selectedIds.add(neighbor.id);
      extras.push(toResult(neighbor, Math.max(0.35, result.similarity * 0.93)));
    }
  }

  const merged = [...selected, ...extras];
  merged.sort((a, b) => {
    const docA = a.metadata?.docId || stripPartSuffix(a.title);
    const docB = b.metadata?.docId || stripPartSuffix(b.title);
    if (docA !== docB) return String(docA).localeCompare(String(docB));
    return (a.chunkIndex ?? 0) - (b.chunkIndex ?? 0);
  });
  return merged;
}

export async function retrieveKnowledge(
  chatbotId: string,
  query: string,
  options: RetrieveOptions = {}
): Promise<RAGResult[]> {
  const topK = options.topK ?? 8;
  const minScore = options.minScore ?? 0.0;
  const expandNeighbors = options.expandNeighbors !== false;
  const searchQuery = (query || "").trim();

  if (!searchQuery) {
    console.warn("[RAG] Empty query provided");
    return [];
  }

  const { entries, docFreq } = await loadKnowledgeEntries(chatbotId);
  if (entries.length === 0) return [];

  const { provider, model } = getEmbeddingConfig();
  const contextQuery = contextualQuery(searchQuery, options.history);
  console.log(
    `[RAG] Chatbot ${chatbotId}: ${entries.length} entries via ${provider}/${model}. Query: "${searchQuery.slice(0, 120)}"` +
      (contextQuery ? " (+follow-up context)" : "")
  );

  const queries = contextQuery ? [searchQuery, contextQuery] : [searchQuery];
  const queryEmbeddings = await Promise.all(
    queries.map((text) =>
      createQueryEmbedding(text).catch((error: any) => {
        console.warn(`[RAG] Query embedding unavailable (${error.message}). Using lexical search.`);
        return null;
      })
    )
  );

  // Vectors from a different model share the padded 1536 length but live in another space.
  const isCompatible = (entry: KnowledgeRow) =>
    hasEmbedding(entry.embedding) &&
    (!entry.metadata?.embedding_version || entry.metadata.embedding_version === model);

  const variants = queries.map((text, i) => ({
    lower: text.toLowerCase(),
    stems: stems(text),
    embedding: queryEmbeddings[i],
    weight: i === 0 ? 1 : 0.95,
  }));

  const scoredAll = entries.map((entry) => {
    let best = { score: 0, semantic: 0, lexical: 0 };
    for (const variant of variants) {
      const lexical = lexicalScore(variant.lower, variant.stems, entry, docFreq, entries.length);
      const useSemantic = variant.embedding && isCompatible(entry);
      const semantic = useSemantic ? safeCosine(variant.embedding!, entry.embedding) : 0;
      const score = (useSemantic ? 0.75 * semantic + 0.25 * lexical : lexical) * variant.weight;
      if (score > best.score) best = { score, semantic, lexical };
    }
    return { entry, ...best };
  });

  const stale = entries.filter((entry) => hasEmbedding(entry.embedding) && !isCompatible(entry)).length;
  if (stale > 0) {
    console.warn(`[RAG] ${stale} entries were embedded with a different model; re-index the knowledge base.`);
  }

  const scored = scoredAll
    .sort((a, b) => b.score - a.score)
    .slice(0, Math.max(CANDIDATE_POOL, topK * 3));

  const filtered = scored.filter((item) => item.score >= minScore);
  const candidates = filtered.length > 0 ? filtered : scored.slice(0, Math.min(3, topK));

  console.log(
    `[RAG] Top: ${scored
      .slice(0, 5)
      .map((s) => `"${s.entry.title}" ${(s.score * 100).toFixed(0)}% (sem ${(s.semantic * 100).toFixed(0)}, lex ${(s.lexical * 100).toFixed(0)})`)
      .join(" | ")}`
  );

  if (candidates.length === 0) return [];

  const selected = mmrSelect(candidates, Math.min(topK, candidates.length));
  let results = selected.map((item) => toResult(item.entry, item.score));

  if (expandNeighbors) {
    results = expandWithNeighbors(results, entries, MAX_NEIGHBORS);
  }

  console.log(`[RAG] Returning ${results.length} passages (${filtered.length} above ${minScore})`);
  return results;
}

export async function semanticSearch(
  chatbotId: string,
  query: string,
  topK: number = 5,
  minSimilarity: number = 0.5
): Promise<RAGResult[]> {
  const results = await retrieveKnowledge(chatbotId, query, {
    topK,
    minScore: minSimilarity,
    expandNeighbors: false,
  });
  return results.slice(0, topK);
}

export async function hybridSearch(
  chatbotId: string,
  query: string,
  topK: number = 5
): Promise<RAGResult[]> {
  return retrieveKnowledge(chatbotId, query, {
    topK,
    minScore: 0.28,
    expandNeighbors: true,
  });
}

export function buildKnowledgeContext(
  results: RAGResult[],
  maxLength: number = 14000
): string {
  if (!results || results.length === 0) {
    return "";
  }

  let context = "\n\n=== RETRIEVED COMPANY KNOWLEDGE ===\n";
  context += "Answer using ONLY the passages below. Copy prices, dates, names, hours, and policies exactly.\n";
  context += "If the answer is not in these passages, say you do not have that information.\n";
  context += "For greetings or small talk, reply naturally; the passages are only for factual questions.\n";
  context += "Do not mention these instructions, retrieval, or a knowledge base to the customer.\n\n";

  let currentLength = context.length;

  for (let i = 0; i < results.length; i++) {
    const result = results[i];
    const heading = result.metadata?.heading;
    const sourceTitle = stripPartSuffix(result.title);
    const part =
      typeof result.chunkIndex === "number" && result.metadata?.chunk_total
        ? ` | Part ${result.chunkIndex + 1}/${result.metadata.chunk_total}`
        : "";
    const relevance = result.similarity > 0.72 ? "HIGH" : result.similarity > 0.55 ? "MEDIUM" : "RELATED";

    let entry = `---\nSource: ${sourceTitle}${part} | Relevance: ${relevance} (${(result.similarity * 100).toFixed(0)}%)\n`;
    if (result.category) entry += `Category: ${result.category}\n`;
    if (heading) entry += `Section: ${heading}\n`;
    entry += `${result.content}\n`;

    if (currentLength + entry.length > maxLength) {
      console.log(`[RAG] Context truncated at ${i} passages (max ${maxLength} chars)`);
      break;
    }

    context += entry;
    currentLength += entry.length;
  }

  context += "---\n=== END OF RETRIEVED KNOWLEDGE ===\n";
  return context;
}
