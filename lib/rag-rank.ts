/**
 * Pure retrieval math: stemming, BM25, exact identifiers, rank fusion.
 * No database or model calls, so chunk ranking can be tested on its own.
 */

export type TermWeight = { term: string; weight: number };

export type LexicalDoc = {
  titleFreq: Map<string, number>;
  contentFreq: Map<string, number>;
  titleLength: number;
  contentLength: number;
};

export type RetrievalConfidence = "high" | "medium" | "low" | "none";
export type RetrievalMode = "chitchat" | "factual";

const STOPWORDS = new Set([
  "the", "a", "an", "and", "or", "but", "is", "are", "was", "were", "be", "been",
  "being", "to", "of", "in", "for", "on", "with", "at", "by", "from", "as", "that",
  "this", "it", "its", "you", "your", "we", "our", "i", "me", "my", "do", "does",
  "did", "can", "could", "would", "should", "what", "which", "who", "how", "when",
  "where", "why", "please", "tell", "about", "need", "want", "get", "has", "have",
  "had", "just", "also", "any", "some", "than", "then", "there",
  "hi", "hello", "hey", "thanks", "thank", "ok", "okay", "will", "am", "us", "they",
  "them", "their", "if", "so", "too", "very", "much", "many", "more", "here", "yes",
]);

const SYNONYM_GROUPS = [
  ["refund", "return", "reimbursement"],
  ["ship", "shipping", "delivery", "dispatch"],
  ["price", "pricing", "cost", "fee"],
  ["hour", "hours"],
  ["cancel", "cancellation"],
  ["track", "tracking"],
  ["warranty", "guarantee"],
  ["password", "login"],
];

const SYNONYMS = new Map<string, string[]>();
for (const group of SYNONYM_GROUPS) {
  const stemmed = [...new Set(group.map((word) => stem(word)))];
  for (const term of stemmed) {
    SYNONYMS.set(
      term,
      stemmed.filter((other) => other !== term)
    );
  }
}

/** Light plural stem. Leaving "-ing" intact avoids turning "pricing" into "pric". */
export function stem(word: string): string {
  if (word.length > 4 && word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (word.length > 5 && /(ches|shes|sses|xes|zes)$/.test(word)) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
  return word;
}

export function termList(text: string): string[] {
  return (text || "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((word) => word.length > 1 && !STOPWORDS.has(word))
    .map(stem);
}

export function termFreq(text: string): Map<string, number> {
  const freq = new Map<string, number>();
  for (const term of termList(text)) freq.set(term, (freq.get(term) || 0) + 1);
  return freq;
}

export function queryTerms(text: string): TermWeight[] {
  const out: TermWeight[] = [];
  const seen = new Set<string>();
  for (const term of termList(text)) {
    if (!seen.has(term)) {
      seen.add(term);
      out.push({ term, weight: 1 });
    }
    for (const synonym of SYNONYMS.get(term) || []) {
      if (seen.has(synonym)) continue;
      seen.add(synonym);
      out.push({ term: synonym, weight: 0.45 });
    }
  }
  return out;
}

export function lexicalDoc(title: string, content: string): LexicalDoc {
  const titleFreq = termFreq(title);
  const contentFreq = termFreq(content);
  let titleLength = 0;
  let contentLength = 0;
  for (const count of titleFreq.values()) titleLength += count;
  for (const count of contentFreq.values()) contentLength += count;
  return { titleFreq, contentFreq, titleLength, contentLength };
}

const K1 = 1.2;
const B = 0.65;

function fieldScore(tf: number, length: number, avgLength: number): number {
  if (tf <= 0) return 0;
  const norm = 1 - B + B * (length / Math.max(1, avgLength));
  return (tf * (K1 + 1)) / (tf + K1 * norm);
}

/**
 * Raw BM25 over the title and the body. Callers divide by the best score in
 * the same result set so a real hit lands near 1 instead of near a theoretical ceiling.
 */
export function bm25Score(
  terms: TermWeight[],
  doc: LexicalDoc,
  docFreq: Map<string, number>,
  totalDocs: number,
  avgTitleLen: number,
  avgContentLen: number
): number {
  if (terms.length === 0 || totalDocs <= 0) return 0;

  let score = 0;
  for (const { term, weight } of terms) {
    const df = docFreq.get(term) || 0;
    const idf = Math.log(1 + (totalDocs - df + 0.5) / (df + 0.5));
    const weighted =
      fieldScore(doc.titleFreq.get(term) || 0, doc.titleLength, avgTitleLen) * 1.8 +
      fieldScore(doc.contentFreq.get(term) || 0, doc.contentLength, avgContentLen);
    score += weight * idf * weighted;
  }

  return score;
}

export function phraseBoost(queryLower: string, titleLower: string, contentLower: string): number {
  const query = queryLower.trim();
  if (query.length < 8 || query.length > 140) return 0;
  if (titleLower.includes(query)) return 0.18;
  if (contentLower.includes(query)) return 0.12;
  return 0;
}

function unique(values: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const value of values) {
    const needle = value.trim().toLowerCase();
    if (needle.length < 3 || seen.has(needle)) continue;
    seen.add(needle);
    out.push(needle);
  }
  return out;
}

/** Identifiers that should win retrieval when the chunk contains them exactly. */
export function criticalNeedles(text: string): string[] {
  if (!text) return [];
  const emails = text.match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi) || [];
  const skus = text.match(/\b(?=[a-z0-9-]*\d)(?=[a-z0-9-]*[a-z])[a-z0-9-]{4,}\b/gi) || [];
  const ids = (text.match(/\b\d{4,}\b/g) || []).filter((value) => !/^(19|20)\d{2}$/.test(value));
  const money =
    text.match(
      /(?:[$€£₹]\s?\d[\d,]*(?:\.\d+)?|\d[\d,]*(?:\.\d+)?\s?(?:usd|eur|gbp|inr|rs|dollars?|euros?))/gi
    ) || [];
  const quoted = [...text.matchAll(/"([^"]{2,80})"|'([^']{2,80})'/g)].map(
    (match) => match[1] || match[2] || ""
  );
  return unique([...emails, ...skus, ...ids, ...money, ...quoted]);
}

export function containsNeedle(haystackLower: string, needle: string): boolean {
  const target = needle.toLowerCase();
  if (!target) return false;
  if (target.includes("@") || target.includes(" ") || /[$€£₹]/.test(target)) {
    return haystackLower.includes(target);
  }
  const escaped = target.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:[^a-z0-9]|$)`, "i").test(haystackLower);
}

export function displayScore(input: {
  semantic: number;
  lexical: number;
  phrase: number;
  exact: boolean;
}): number {
  const mixed = input.semantic > 0 ? 0.72 * input.semantic + 0.28 * input.lexical : input.lexical;
  return Math.min(1, mixed + input.phrase + (input.exact ? 0.22 : 0));
}

/** Reciprocal rank fusion. Ranks are 1-based; null means that signal had no hit. */
export function rrfScore(
  semanticRank: number | null,
  lexicalRank: number | null,
  exact: boolean
): number {
  const k = 60;
  let score = 0;
  if (semanticRank != null) score += 1 / (k + semanticRank);
  if (lexicalRank != null) score += 1.15 / (k + lexicalRank);
  if (exact) score += 0.08;
  return score;
}

export function retrievalConfidence(input: {
  blend: number;
  semantic: number;
  lexical: number;
  exact: boolean;
  embeddingAvailable: boolean;
}): RetrievalConfidence {
  if (input.exact && (input.lexical >= 0.12 || input.semantic >= 0.22)) return "high";
  if (input.semantic >= 0.62 && input.lexical >= 0.1) return "high";
  if (input.semantic >= 0.74) return "high";
  if (input.blend >= 0.5) return "medium";
  if (!input.embeddingAvailable && input.lexical >= 0.42) return "medium";
  if (input.blend >= 0.34) return "low";
  return "none";
}

const CHITCHAT =
  /^(hi|hello|hey|hi there|hello there|hey there|good morning|good afternoon|good evening|good night|thanks|thank you|thank you so much|thanks a lot|ok|okay|okay thanks|ok thanks|bye|goodbye|see you|how are you|how are you doing|what'?s up|whats up)[.!? ]*$/i;

export function isChitchat(text: string): boolean {
  const trimmed = (text || "").trim();
  if (!trimmed || trimmed.length > 60) return false;
  if (/[@\d]|https?:/i.test(trimmed)) return false;
  return CHITCHAT.test(trimmed.replace(/\s+/g, " "));
}

const FOLLOW_UP_START =
  /^(what about|how about|and\b|also\b|but\b|same\b|that\b|those\b|these\b|it\b|this\b|they\b|ok\b|okay\b|so\b|yes\b|yeah\b|no\b)/i;
const ANAPHORA = /\b(it|its|that|this|those|these|they|them|there|one|ones)\b/i;

export function buildContextualQuery(
  query: string,
  history?: Array<{ role?: string; content?: string }>
): string | null {
  if (!history || history.length === 0) return null;

  const wordCount = query.split(/\s+/).filter(Boolean).length;
  const isFollowUp =
    FOLLOW_UP_START.test(query) ||
    /\b(what|how) about\b/i.test(query) ||
    wordCount <= 4 ||
    (wordCount <= 12 && ANAPHORA.test(query));
  if (!isFollowUp) return null;

  const recent = [...history].reverse();
  const previousUser = recent.find(
    (item) => item.role === "user" && typeof item.content === "string" && item.content.trim()
  );
  const previousAssistant = recent.find(
    (item) => item.role === "assistant" && typeof item.content === "string" && item.content.trim()
  );
  if (!previousUser?.content) return null;

  const userText = previousUser.content.trim().slice(0, 240);
  if (userText.toLowerCase() === query.trim().toLowerCase()) return null;

  const assistantText = (previousAssistant?.content || "")
    .replace(/\[(CONVERSATION_ENDED|HUMAN_AGENT_REQUESTED|LEAD_CAPTURED)\]/gi, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 180);

  const combined = [userText, assistantText, query.trim()].filter(Boolean).join("\n");
  return combined.slice(0, 700);
}
