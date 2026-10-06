import { prisma } from "@/lib/prisma";
import { createEmbedding, cosineSimilarity } from "@/lib/embeddings";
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
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

type CacheEntry = { entries: KnowledgeRow[]; cachedAt: number };
const ragCache = new Map<string, CacheEntry>();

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

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 1 && !STOPWORDS.has(word));
}

function lexicalScore(query: string, title: string, content: string): number {
  const queryLower = query.toLowerCase().trim();
  const titleLower = (title || "").toLowerCase();
  const contentLower = (content || "").toLowerCase();
  const terms = tokenize(query);

  if (terms.length === 0) {
    if (titleLower.includes(queryLower) || contentLower.includes(queryLower)) return 0.55;
    return 0;
  }

  let titleHits = 0;
  let contentHits = 0;
  for (const term of terms) {
    if (titleLower.includes(term)) titleHits += 1;
    if (contentLower.includes(term)) contentHits += 1;
    // Partial match bonus
    if (!titleLower.includes(term) && !contentLower.includes(term)) {
      for (const word of titleLower.split(/\s+/)) {
        if (word.includes(term) || term.includes(word)) {
          titleHits += 0.5;
          break;
        }
      }
      for (const word of contentLower.split(/\s+/)) {
        if (word.includes(term) || term.includes(word)) {
          contentHits += 0.5;
          break;
        }
      }
    }
  }

  const titleScore = titleHits / terms.length;
  const contentScore = contentHits / terms.length;
  const phraseBonus =
    (queryLower.length > 5 && (titleLower.includes(queryLower) || contentLower.includes(queryLower)))
      ? 0.22
      : 0;

  return Math.min(1, titleScore * 0.5 + contentScore * 0.38 + phraseBonus);
}

function buildSearchQuery(
  query: string,
  history?: Array<{ role?: string; content?: string }>
): string {
  const trimmed = query.trim();
  if (!history || history.length === 0) return trimmed;

  const wordCount = trimmed.split(/\s+/).filter(Boolean).length;
  const followUp = /^(what about|and |also |that |those |it\b|this\b|the same|how much|when\b|where\b|why\b|ok\b|okay\b)/i.test(trimmed);
  if (wordCount > 10 && !followUp) return trimmed;

  const previousUser = [...history]
    .reverse()
    .find((item) => item.role === "user" && typeof item.content === "string" && item.content.trim());

  if (!previousUser?.content) return trimmed;

  const previous = previousUser.content.trim().slice(0, 280);
  if (previous.toLowerCase() === trimmed.toLowerCase()) return trimmed;
  return `${previous}\n${trimmed}`.slice(0, 500);
}

async function loadKnowledgeEntries(chatbotId: string): Promise<KnowledgeRow[]> {
  const cached = ragCache.get(chatbotId);
  if (cached && Date.now() - cached.cachedAt < CACHE_TTL_MS) {
    return cached.entries;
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
      }))
    );

    if (batch.length < LOAD_BATCH) break;
  }

  ragCache.set(chatbotId, { entries, cachedAt: Date.now() });
  return entries;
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
  const searchQuery = buildSearchQuery(query, options.history);
  
  console.log(`[RAG] Query: "${searchQuery.substring(0, 120)}..."`);

  if (!searchQuery) {
    console.warn("[RAG] Empty query provided");
    return [];
  }

  const { provider, model } = getEmbeddingConfig();
  console.log(`[RAG] Retrieve for chatbot ${chatbotId} via ${provider}/${model}: "${searchQuery.substring(0, 120)}..."`);

  const entries = await loadKnowledgeEntries(chatbotId);
  if (entries.length === 0) return [];

  
  console.log(`[RAG] Loaded ${entries.length} knowledge entries`);
  entries.slice(0, 3).forEach((entry, i) => {
    console.log(`[RAG] Entry ${i + 1}: ${entry.title} - ${entry.content.substring(0, 100)}...`);
  });
  
  let queryEmbedding: number[] | null = null;
  try {
    queryEmbedding = await createEmbedding(searchQuery);
  } catch (error: any) {
    console.warn(`[RAG] Query embedding unavailable (${error.message}). Using lexical search.`);
  }

  const scored = entries
    .map((entry) => {
      const lexical = lexicalScore(searchQuery, entry.title, entry.content);
      const semantic =
        queryEmbedding && hasEmbedding(entry.embedding)
          ? safeCosine(queryEmbedding, entry.embedding)
          : 0;
      const score = queryEmbedding && hasEmbedding(entry.embedding)
        ? 0.72 * semantic + 0.28 * lexical
        : lexical;
      return { entry, score, semantic, lexical };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, Math.max(CANDIDATE_POOL, topK * 3));
    
  // Always return at least some results if we have entries
  const filtered = scored.filter((item) => item.score >= minScore);
  const candidates = filtered.length > 0 ? filtered : scored.slice(0, topK);
  
  console.log(`[RAG] Total entries: ${entries.length}`);
  
  // Debug: Show all entries and their scores
  console.log(`[RAG] === ALL SCORES ===`);
  scored.forEach((item, i) => {
    console.log(`[RAG] ${i + 1}. "${item.entry.title}" - Score: ${(item.score * 100).toFixed(1)}% (Lex: ${(item.lexical * 100).toFixed(1)}%, Sem: ${(item.semantic * 100).toFixed(1)}%)`);
  });
  
  console.log(`[RAG] Top 5 scores: ${scored.slice(0, 5).map(s => `${(s.score * 100).toFixed(1)}%`).join(', ')}`);
  console.log(`[RAG] Filtered: ${filtered.length}, Candidates: ${candidates.length}`);
  
  if (candidates.length === 0) {
    console.log("[RAG] No passages passed the relevance threshold");
    return [];
  }
  
  const selected = mmrSelect(candidates, Math.min(topK, candidates.length));
  let results = selected.map((item) => toResult(item.entry, item.score));

  if (expandNeighbors) {
    results = expandWithNeighbors(results, entries, MAX_NEIGHBORS);
  }

  console.log(`[RAG] Returning ${results.length} passages (hybrid, min ${minScore})`);
  results.slice(0, topK).forEach((result, index) => {
    console.log(`[RAG] ${index + 1}. "${result.title}" ${(result.similarity * 100).toFixed(1)}%`);
  });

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
