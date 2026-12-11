import { prisma } from "@/lib/prisma";
import { createQueryEmbedding, cosineSimilarity } from "@/lib/embeddings";
import { getEmbeddingConfig } from "@/lib/ai-config";
import { stripPartSuffix } from "@/lib/knowledge-text";
import {
  bm25Score,
  buildContextualQuery,
  containsNeedle,
  criticalNeedles,
  displayScore,
  isChitchat,
  lexicalDoc,
  phraseBoost,
  queryTerms,
  retrievalConfidence,
  rrfScore,
  type LexicalDoc,
  type RetrievalConfidence,
  type RetrievalMode,
} from "@/lib/rag-rank";

export type { RetrievalConfidence, RetrievalMode };

export interface RAGResult {
  id: string;
  title: string;
  content: string;
  category: string | null;
  similarity: number;
  chunkIndex: number | null;
  metadata: any;
  sourceUrl?: string | null;
}

export type RetrievalPack = {
  results: RAGResult[];
  confidence: RetrievalConfidence;
  mode: RetrievalMode;
};

type KnowledgeRow = {
  id: string;
  title: string;
  content: string;
  category: string | null;
  chunkIndex: number | null;
  metadata: any;
  sourceUrl: string | null;
  embedding: number[];
  lexical: LexicalDoc;
  searchText: string;
};

type RetrieveOptions = {
  topK?: number;
  /** Drop hits whose blended score and cosine both sit under this value. */
  minScore?: number;
  expandNeighbors?: boolean;
  /** Rank and filter by cosine only. Used by the dashboard semantic test. */
  semanticOnly?: boolean;
  history?: Array<{ role?: string; content?: string }>;
};

type Scored = {
  entry: KnowledgeRow;
  semantic: number;
  lexical: number;
  phrase: number;
  exact: boolean;
  blend: number;
  rrf: number;
};

const MAX_INDEX_ENTRIES = 4000;
const LOAD_BATCH = 400;
const CANDIDATE_POOL = 36;
const MAX_NEIGHBORS = 6;

type CacheEntry = {
  entries: KnowledgeRow[];
  docFreq: Map<string, number>;
  avgTitleLen: number;
  avgContentLen: number;
  signature: string;
  truncated: boolean;
};

const globalForRag = globalThis as unknown as { ragCache?: Map<string, CacheEntry> };
const ragCache = (globalForRag.ragCache ??= new Map<string, CacheEntry>());

export function invalidateRagCache(chatbotId: string) {
  ragCache.delete(chatbotId);
}

export function invalidateAllRagCache() {
  ragCache.clear();
}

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

async function knowledgeSignature(chatbotId: string): Promise<{ signature: string; count: number }> {
  const [count, latest] = await Promise.all([
    prisma.knowledgeBase.count({ where: { chatbotId, isActive: true } }),
    prisma.knowledgeBase.findFirst({
      where: { chatbotId, isActive: true },
      orderBy: { updatedAt: "desc" },
      select: { updatedAt: true },
    }),
  ]);
  return {
    count,
    signature: `${count}:${latest?.updatedAt ? new Date(latest.updatedAt).getTime() : 0}`,
  };
}

async function loadKnowledgeEntries(chatbotId: string): Promise<CacheEntry> {
  const { signature, count } = await knowledgeSignature(chatbotId);
  const cached = ragCache.get(chatbotId);
  if (cached && cached.signature === signature) return cached;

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
        sourceUrl: true,
        embedding: true,
      },
      orderBy: { id: "asc" },
      skip,
      take: LOAD_BATCH,
    });

    for (const entry of batch) {
      const heading = (entry.metadata as { heading?: string } | null)?.heading || "";
      const titleText = `${stripPartSuffix(entry.title)} ${heading}`.trim();
      entries.push({
        ...entry,
        embedding: Array.isArray(entry.embedding) ? entry.embedding : [],
        lexical: lexicalDoc(titleText, entry.content),
        searchText: `${entry.title}\n${heading}\n${entry.content}`.toLowerCase(),
      });
    }

    if (batch.length < LOAD_BATCH) break;
  }

  const docFreq = new Map<string, number>();
  let titleSum = 0;
  let contentSum = 0;
  for (const entry of entries) {
    titleSum += entry.lexical.titleLength;
    contentSum += entry.lexical.contentLength;
    const seen = new Set<string>([
      ...entry.lexical.titleFreq.keys(),
      ...entry.lexical.contentFreq.keys(),
    ]);
    for (const term of seen) docFreq.set(term, (docFreq.get(term) || 0) + 1);
  }

  const loaded: CacheEntry = {
    entries,
    docFreq,
    avgTitleLen: entries.length ? titleSum / entries.length : 1,
    avgContentLen: entries.length ? contentSum / entries.length : 1,
    signature,
    truncated: count > entries.length,
  };
  ragCache.set(chatbotId, loaded);

  if (loaded.truncated) {
    console.warn(
      `[RAG] Chatbot ${chatbotId} has ${count} active chunks. Search uses the first ${entries.length}.`
    );
  }

  return loaded;
}

function toResult(entry: KnowledgeRow, similarity: number): RAGResult {
  return {
    id: entry.id,
    title: entry.title,
    content: entry.content,
    category: entry.category,
    chunkIndex: entry.chunkIndex,
    metadata: entry.metadata,
    sourceUrl: entry.sourceUrl,
    similarity,
  };
}

function docKey(entry: { title: string; metadata: any }): string {
  return String(entry.metadata?.docId || stripPartSuffix(entry.title));
}

function mmrSelect(scored: Scored[], topK: number, lambda = 0.84): Scored[] {
  const remaining = [...scored];
  const selected: Scored[] = [];

  while (selected.length < topK && remaining.length > 0) {
    let bestIndex = 0;
    let bestScore = Number.NEGATIVE_INFINITY;

    for (let i = 0; i < remaining.length; i++) {
      const candidate = remaining[i];
      let redundancy = 0;
      for (const chosen of selected) {
        const sameDocument = docKey(candidate.entry) === docKey(chosen.entry);
        if (hasEmbedding(candidate.entry.embedding) && hasEmbedding(chosen.entry.embedding)) {
          const cosine = safeCosine(candidate.entry.embedding, chosen.entry.embedding);
          // Overlapping chunks of one document are similar on purpose.
          redundancy = Math.max(redundancy, sameDocument ? cosine * 0.35 : cosine);
        } else if (sameDocument) {
          redundancy = Math.max(redundancy, 0.12);
        }
      }
      const mmrScore = lambda * candidate.rrf - (1 - lambda) * redundancy;
      if (mmrScore > bestScore) {
        bestScore = mmrScore;
        bestIndex = i;
      }
    }

    selected.push(remaining.splice(bestIndex, 1)[0]);
  }

  return selected;
}

function expandWithNeighbors(selected: Scored[], allEntries: KnowledgeRow[], maxExtra: number): RAGResult[] {
  const bySlot = new Map<string, KnowledgeRow>();
  for (const entry of allEntries) {
    if (typeof entry.chunkIndex !== "number") continue;
    bySlot.set(`${docKey(entry)}:${entry.chunkIndex}`, entry);
  }

  const anchors = selected.map((item) => toResult(item.entry, item.blend));
  const extras: RAGResult[] = [];
  const seen = new Set(anchors.map((item) => item.id));

  selected.forEach((item, anchorIndex) => {
    const index = item.entry.chunkIndex;
    if (typeof index !== "number") return;
    const radius = anchorIndex === 0 ? 2 : 1;
    const key = docKey(item.entry);

    for (let offset = -radius; offset <= radius; offset++) {
      if (offset === 0 || extras.length >= maxExtra) continue;
      const neighbor = bySlot.get(`${key}:${index + offset}`);
      if (!neighbor || seen.has(neighbor.id)) continue;
      seen.add(neighbor.id);
      extras.push(toResult(neighbor, Math.max(0.3, item.blend * 0.9)));
    }
  });

  return orderPassages(anchors, extras);
}

function orderPassages(anchors: RAGResult[], extras: RAGResult[]): RAGResult[] {
  type Group = { best: number; items: RAGResult[] };
  const groups = new Map<string, Group>();

  const add = (result: RAGResult, rank: number) => {
    const key = docKey(result);
    const group = groups.get(key) || { best: rank, items: [] };
    group.best = Math.min(group.best, rank);
    if (!group.items.some((item) => item.id === result.id)) group.items.push(result);
    groups.set(key, group);
  };

  anchors.forEach((result, index) => add(result, index));
  extras.forEach((result, index) => add(result, anchors.length + index));

  const ordered = [...groups.values()].sort((a, b) => a.best - b.best);
  const out: RAGResult[] = [];
  for (const group of ordered) {
    group.items.sort((a, b) => (a.chunkIndex ?? 0) - (b.chunkIndex ?? 0));
    out.push(...group.items);
  }
  return out;
}

function ranksFor(
  scored: Array<{ id: string; semantic: number; lexical: number }>,
  pick: (item: { semantic: number; lexical: number }) => number,
  minimum: number
) {
  const sorted = scored
    .filter((item) => pick(item) >= minimum)
    .sort((a, b) => pick(b) - pick(a));
  const ranks = new Map<string, number>();
  sorted.forEach((item, index) => ranks.set(item.id, index + 1));
  return ranks;
}

export async function retrieveForAnswer(
  chatbotId: string,
  query: string,
  options: RetrieveOptions = {}
): Promise<RetrievalPack> {
  const searchQuery = (query || "").trim();
  if (!searchQuery) return { results: [], confidence: "none", mode: "factual" };
  if (isChitchat(searchQuery)) return { results: [], confidence: "none", mode: "chitchat" };

  const topK = options.topK ?? 6;
  const minScore = options.minScore ?? 0;
  const expandNeighbors = options.expandNeighbors !== false && !options.semanticOnly;

  const loaded = await loadKnowledgeEntries(chatbotId);
  if (loaded.entries.length === 0) return { results: [], confidence: "none", mode: "factual" };

  const { provider, model } = getEmbeddingConfig();
  const contextQuery = buildContextualQuery(searchQuery, options.history);
  const queries = contextQuery ? [searchQuery, contextQuery] : [searchQuery];

  console.log(
    `[RAG] Chatbot ${chatbotId}: ${loaded.entries.length} chunks via ${provider}/${model}.` +
      (contextQuery ? " Follow-up context added." : "")
  );

  const queryEmbeddings = await Promise.all(
    queries.map((text) =>
      createQueryEmbedding(text).catch((error: any) => {
        console.warn(`[RAG] Query embedding unavailable (${error.message}). Lexical search only.`);
        return null;
      })
    )
  );
  const embeddingAvailable = queryEmbeddings.some((vector) => hasEmbedding(vector || undefined));

  const isCompatible = (entry: KnowledgeRow) =>
    hasEmbedding(entry.embedding) &&
    (!entry.metadata?.embedding_version || entry.metadata.embedding_version === model);

  const stale = loaded.entries.filter((entry) => hasEmbedding(entry.embedding) && !isCompatible(entry)).length;
  if (stale > 0) {
    console.warn(`[RAG] ${stale} chunks were embedded with another model. Reindex the knowledge base.`);
  }

  const needles = criticalNeedles(searchQuery);
  const variants = queries.map((text, index) => ({
    lower: text.toLowerCase(),
    terms: queryTerms(text),
    embedding: queryEmbeddings[index],
    weight: index === 0 ? 1 : 0.92,
  }));

  const gathered = loaded.entries.map((entry) => {
    let semantic = 0;
    let rawLexical = 0;
    let phrase = 0;

    for (let variantIndex = 0; variantIndex < variants.length; variantIndex++) {
      const variant = variants[variantIndex];
      const lexical =
        bm25Score(
          variant.terms,
          entry.lexical,
          loaded.docFreq,
          loaded.entries.length,
          loaded.avgTitleLen,
          loaded.avgContentLen
        ) * variant.weight;
      const variantSemantic = Math.max(
        0,
        variant.embedding && isCompatible(entry)
          ? safeCosine(variant.embedding, entry.embedding) * variant.weight
          : 0
      );
      if (lexical > rawLexical) rawLexical = lexical;
      if (variantSemantic > semantic) semantic = variantSemantic;
      if (variantIndex === 0) {
        phrase = phraseBoost(variant.lower, stripPartSuffix(entry.title).toLowerCase(), entry.searchText);
      }
    }

    const exact =
      needles.length > 0 && needles.some((needle) => containsNeedle(entry.searchText, needle));
    return { id: entry.id, entry, semantic, rawLexical, phrase, exact };
  });

  const maxLexical = gathered.reduce((max, item) => Math.max(max, item.rawLexical), 0);
  const partial: Array<Omit<Scored, "rrf"> & { id: string }> = gathered.map((item) => {
    const lexical = maxLexical > 0 ? item.rawLexical / maxLexical : 0;
    const blend = displayScore({
      semantic: item.semantic,
      lexical,
      phrase: item.phrase,
      exact: item.exact,
    });
    return { ...item, lexical, blend };
  });

  const semanticRanks = ranksFor(partial, (item) => item.semantic, 0.08);
  const lexicalRanks = ranksFor(partial, (item) => item.lexical, 0.04);

  let scored: Scored[] = partial
    .map((item) => ({
      ...item,
      rrf: rrfScore(semanticRanks.get(item.id) ?? null, lexicalRanks.get(item.id) ?? null, item.exact),
    }))
    .sort((a, b) => b.rrf - a.rrf || b.blend - a.blend);

  if (options.semanticOnly) {
    const minimum = minScore > 0 ? minScore : 0.5;
    scored = scored
      .filter((item) => item.exact || item.semantic >= minimum)
      .sort((a, b) => b.semantic - a.semantic || b.lexical - a.lexical);
    const picked = scored.slice(0, topK).map((item) => toResult(item.entry, item.semantic));
    return {
      results: picked,
      confidence: confidenceOf(scored[0], embeddingAvailable),
      mode: "factual",
    };
  }

  if (minScore > 0) {
    scored = scored.filter(
      (item) => item.exact || item.blend >= minScore || item.semantic >= minScore
    );
  }

  const best = scored[0];
  const confidence = confidenceOf(best, embeddingAvailable);
  if (!best || (confidence === "none" && !best.exact)) {
    console.log("[RAG] No passage cleared the relevance gate.");
    return { results: [], confidence: "none", mode: "factual" };
  }

  const floor = Math.max(0.32, best.blend * 0.76);
  const gated = scored
    .filter((item) => item.exact || item.blend >= floor)
    .slice(0, Math.max(CANDIDATE_POOL, topK * 4));

  console.log(
    `[RAG] Top: ${gated
      .slice(0, 5)
      .map(
        (item) =>
          `"${item.entry.title}" blend ${(item.blend * 100).toFixed(0)}% (sem ${(item.semantic * 100).toFixed(0)}, lex ${(item.lexical * 100).toFixed(0)}${item.exact ? ", exact" : ""})`
      )
      .join(" | ")} | confidence ${confidence}`
  );

  if (gated.length === 0) return { results: [], confidence: "none", mode: "factual" };

  const selected = mmrSelect(gated, Math.min(topK, gated.length));
  const results = expandNeighbors
    ? expandWithNeighbors(selected, loaded.entries, MAX_NEIGHBORS)
    : selected.map((item) => toResult(item.entry, item.blend));

  console.log(`[RAG] Returning ${results.length} passages.`);
  return { results, confidence, mode: "factual" };
}

function confidenceOf(
  best: { blend: number; semantic: number; lexical: number; exact: boolean } | undefined,
  embeddingAvailable: boolean
): RetrievalConfidence {
  if (!best) return "none";
  return retrievalConfidence({ ...best, embeddingAvailable });
}

export async function retrieveKnowledge(
  chatbotId: string,
  query: string,
  options: RetrieveOptions = {}
): Promise<RAGResult[]> {
  const pack = await retrieveForAnswer(chatbotId, query, options);
  return pack.results;
}

export async function semanticSearch(
  chatbotId: string,
  query: string,
  topK: number = 5,
  minSimilarity: number = 0.5
): Promise<RAGResult[]> {
  const pack = await retrieveForAnswer(chatbotId, query, {
    topK,
    minScore: minSimilarity,
    expandNeighbors: false,
    semanticOnly: true,
  });
  return pack.results.slice(0, topK);
}

export async function hybridSearch(
  chatbotId: string,
  query: string,
  topK: number = 5
): Promise<RAGResult[]> {
  return retrieveKnowledge(chatbotId, query, {
    topK,
    expandNeighbors: true,
  });
}

function flatPassage(text: string): string {
  return text.toLowerCase().replace(/\s+/g, " ").trim();
}

/** Drop sentences a later chunk of the same document already repeated. */
function unseenPassage(previous: string, next: string): string {
  const prior = flatPassage(previous);
  const incoming = next.trim();
  if (!incoming) return "";
  if (prior.includes(flatPassage(incoming))) return "";

  const sentences = incoming
    .split(/(?<=[.!?])\s+|\n+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
  if (sentences.length <= 1) return incoming;

  const kept = sentences.filter((sentence) => {
    const key = flatPassage(sentence);
    return key.length > 0 && !prior.includes(key);
  });
  if (kept.length === 0) return "";
  if (kept.length === sentences.length) return incoming;
  return kept.join(" ").trim();
}

export function buildKnowledgeContext(results: RAGResult[], maxLength: number = 11000): string {
  if (!results || results.length === 0) return "";

  let context = "";
  let used = 0;
  const seenByDoc = new Map<string, string>();

  for (let i = 0; i < results.length; i++) {
    const result = results[i];
    const heading = result.metadata?.heading;
    const sourceTitle = stripPartSuffix(result.title);
    const doc = `${sourceTitle}\n${result.category || ""}`;
    const prior = seenByDoc.get(doc) || "";
    const content = prior ? unseenPassage(prior, result.content) : result.content.trim();
    if (!content) continue;
    seenByDoc.set(doc, `${prior}\n${content}`);

    const part =
      typeof result.chunkIndex === "number" && result.metadata?.chunk_total
        ? ` | Part ${result.chunkIndex + 1}/${result.metadata.chunk_total}`
        : "";
    const match = result.similarity > 0.72 ? "HIGH" : result.similarity > 0.48 ? "MEDIUM" : "LOW";

    let entry = `[${i + 1}] ${sourceTitle}${part} | Match: ${match}\n`;
    if (result.category) entry += `Category: ${result.category}\n`;
    if (heading) entry += `Section: ${heading}\n`;
    entry += `${content}\n\n`;

    if (used + entry.length > maxLength) {
      console.log(`[RAG] Context truncated at ${i} passages (max ${maxLength} chars)`);
      break;
    }

    context += entry;
    used += entry.length;
  }

  return context.trim();
}
