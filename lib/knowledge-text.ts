import { encode, decode } from "gpt-tokenizer";
import { getTokenCount } from "@/lib/token-utils";

/** Small enough to retrieve a single fact, with enough overlap to survive a split. */
export const RAG_CHUNK_TOKENS = 320;
export const RAG_CHUNK_OVERLAP = 80;
export const RAG_MIN_CHUNK_TOKENS = 18;

export type ExtractKind = "pdf" | "html" | "csv" | "plain";

export type KnowledgeChunk = {
  content: string;
  heading: string | null;
};

export function stripPartSuffix(title: string): string {
  return (title || "").replace(/\s*\(Part\s*\d+\s*\/\s*\d+\)\s*$/i, "").trim();
}

export function restoreDocumentStructure(text: string): string {
  let restored = text.replace(/\r\n?/g, "\n");

  restored = restored.replace(/\s+•\s+/g, "\n• ");
  restored = restored.replace(
    /(?<!\n)\s+(\d{1,2}\.\s+[A-Z][^:\n]{8,90}?)(?=\s+(?:The |This |Our |As ))/g,
    "\n\n$1\n"
  );
  restored = restored.replace(
    /\s+((?:Reservation Policy|Refund & Order Modification Policy|Temperature Control Thresholds|Sanitization Protocol|Operating Hours):)/g,
    "\n$1"
  );

  return restored.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

function isSectionHeading(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed || trimmed.length > 120) return false;
  if (/^#{1,6}\s+\S/.test(trimmed)) return true;
  if (/^\d{1,2}\.\s+[A-Z][^:]{6,100}$/.test(trimmed) && trimmed.split(/\s+/).filter(Boolean).length >= 3) {
    return true;
  }
  if (/^[A-Z][A-Z0-9 ,/&()'%-]{7,90}$/.test(trimmed) && !/[.!?]$/.test(trimmed)) return true;
  return false;
}

export function cleanExtractedText(text: string, kind: ExtractKind = "plain"): string {
  if (!text) return "";

  let cleaned = text.replace(/\r\n?/g, "\n").replace(/\u000c/g, "\n").replace(/\u00a0/g, " ");

  cleaned = cleaned
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'");

  if (kind === "csv") {
    return cleaned.replace(/\n{3,}/g, "\n\n").trim();
  }

  if (kind === "pdf") {
    cleaned = cleaned.replace(/(\w)-\n(\w)/g, "$1$2");
    cleaned = joinSplitHeadings(joinSplitHeadings(cleaned));
    cleaned = restoreDocumentStructure(cleaned);
    cleaned = joinWrappedPdfLines(cleaned);
    cleaned = cleaned.replace(/^\s*(page\s+)?\d+(\s*(of|\/)\s*\d+)?\s*$/gim, "");
    cleaned = dropRepeatedShortLines(cleaned);
  } else if (kind === "plain" || kind === "html") {
    cleaned = joinSplitHeadings(joinSplitHeadings(cleaned));
    cleaned = restoreDocumentStructure(cleaned);
  }

  cleaned = cleaned
    .replace(/[ \t]+\n/g, "\n")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return cleaned;
}

export function htmlToKnowledgeText(html: string): { title: string; text: string } {
  const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  const title = decodeHtmlEntities(titleMatch ? titleMatch[1].trim() : "");

  let body = html
    .replace(/<head\b[^<]*(?:(?!<\/head>)<[^<]*)*<\/head>/gi, " ")
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, " ")
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, " ")
    .replace(/<noscript\b[^<]*(?:(?!<\/noscript>)<[^<]*)*<\/noscript>/gi, " ")
    .replace(/<svg\b[^<]*(?:(?!<\/svg>)<[^<]*)*<\/svg>/gi, " ")
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, " ")
    .replace(/<form\b[^<]*(?:(?!<\/form>)<[^<]*)*<\/form>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<header\b[^<]*(?:(?!<\/header>)<[^<]*)*<\/header>/gi, " ")
    .replace(/<footer\b[^<]*(?:(?!<\/footer>)<[^<]*)*<\/footer>/gi, " ")
    .replace(/<nav\b[^<]*(?:(?!<\/nav>)<[^<]*)*<\/nav>/gi, " ")
    .replace(/<aside\b[^<]*(?:(?!<\/aside>)<[^<]*)*<\/aside>/gi, " ");

  body = body
    .replace(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi, (_, _level, inner) => {
      const heading = stripTags(inner).trim();
      return heading ? `\n\n## ${heading}\n\n` : "\n\n";
    })
    .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (_, inner) => `- ${stripTags(inner).trim()}\n`)
    .replace(/<\/(p|div|article|section|blockquote|ul|ol)>/gi, "\n\n")
    .replace(/<\/tr>/gi, "\n")
    .replace(/<\/(td|th)>/gi, " | ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " ");

  const text = cleanExtractedText(decodeHtmlEntities(body), "html");
  return { title, text };
}

function looksTabular(text: string): boolean {
  const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
  if (lines.length < 4) return false;
  const tabular = lines.filter((line) => {
    if ((line.match(/\|/g) || []).length >= 2) return true;
    const cells = line.split(",");
    return cells.length >= 4 && line.length < 500 && cells.every((cell) => cell.trim().length < 120);
  });
  return tabular.length / lines.length >= 0.7;
}

/** Repeat the header on every piece so a price row never loses its column names. */
function chunkTable(text: string, maxTokens: number): KnowledgeChunk[] {
  const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
  const header = lines[0];
  const rows = lines.slice(1);
  const chunks: KnowledgeChunk[] = [];
  let batch: string[] = [];

  const flush = () => {
    if (batch.length === 0) return;
    chunks.push({
      content: [header, ...batch].join("\n"),
      heading: header.slice(0, 80),
    });
    batch = [];
  };

  for (const row of rows) {
    const candidate = [header, ...batch, row].join("\n");
    if (batch.length > 0 && getTokenCount(candidate) > maxTokens) flush();
    batch.push(row);
    if (getTokenCount([header, ...batch].join("\n")) > maxTokens) flush();
  }
  flush();
  return chunks.length > 0 ? chunks : [{ content: text, heading: null }];
}

/** Keep a short question attached to the answer that follows it. */
function glueQuestions(blocks: string[], maxTokens: number): string[] {
  const glued: string[] = [];
  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    const next = blocks[i + 1];
    const isQuestion = /\?\s*$/.test(block) && getTokenCount(block) <= 90;
    if (isQuestion && next && getTokenCount(`${block}\n\n${next}`) <= maxTokens) {
      glued.push(`${block}\n\n${next}`);
      i += 1;
      continue;
    }
    glued.push(block);
  }
  return glued;
}

export function chunkKnowledgeDocument(
  text: string,
  maxTokens: number = RAG_CHUNK_TOKENS,
  overlapTokens: number = RAG_CHUNK_OVERLAP
): KnowledgeChunk[] {
  const raw = (text || "").replace(/\r\n?/g, "\n").trim();
  if (!raw) return [];
  if (looksTabular(raw)) return dedupeChunks(chunkTable(raw, maxTokens));

  const cleaned = cleanExtractedText(raw, "plain");
  if (!cleaned) return [];

  if (getTokenCount(cleaned) <= maxTokens) {
    return [{ content: cleaned, heading: null }];
  }

  const sections = mergeTinySections(splitIntoSections(cleaned));
  const chunks: KnowledgeChunk[] = [];

  for (const section of sections) {
    const packed = packBlocks(section.body, maxTokens, overlapTokens);
    for (const piece of packed) {
      const content = section.heading ? `${section.heading}\n\n${piece}` : piece;
      if (getTokenCount(content) < RAG_MIN_CHUNK_TOKENS && sections.length > 1) {
        continue;
      }
      chunks.push({
        content: content.trim(),
        heading: section.heading,
      });
    }
  }

  const unique = dedupeChunks(chunks);
  return unique.length > 0 ? unique : [{ content: cleaned, heading: null }];
}

function dedupeChunks(chunks: KnowledgeChunk[]): KnowledgeChunk[] {
  const unique: KnowledgeChunk[] = [];
  const seen = new Set<string>();
  for (const chunk of chunks) {
    const key = chunk.content.replace(/\s+/g, " ").slice(0, 280).toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(chunk);
  }
  return unique;
}

export function buildEmbeddingText(input: {
  title: string;
  content: string;
  category?: string | null;
  heading?: string | null;
  sourceType?: string | null;
}): string {
  const lines = [`Document: ${stripPartSuffix(input.title)}`];
  if (input.category) lines.push(`Category: ${input.category}`);
  if (input.sourceType) lines.push(`Source: ${input.sourceType}`);
  if (input.heading) lines.push(`Section: ${input.heading}`);
  lines.push("", input.content);
  return lines.join("\n");
}

function joinSplitHeadings(text: string): string {
  const lines = text.split("\n");
  const joined: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) {
      joined.push(lines[i]);
      continue;
    }

    let nextIndex = i + 1;
    while (nextIndex < lines.length && !lines[nextIndex].trim()) nextIndex += 1;
    const next = lines[nextIndex]?.trim() || "";

    const shortNumbered = /^\d{1,2}\.\s+\S/.test(line) && line.length <= 48;
    const canContinue = Boolean(next) && !/^\d{1,2}\.\s+/.test(next) && /^[A-Z]/.test(next);

    if (shortNumbered && canContinue) {
      let continuation = next;
      let remainder = "";
      const split = next.match(
        /^(.{3,80}?)(?=\s+(?:The |This |Our |As |If |Walk-|All |Temperature |However |Sanitization |[A-Z][A-Za-z0-9 &/,'-]{2,40}(?:Policy|Protocol|Thresholds):))/
      );
      if (split) {
        continuation = split[1].trim();
        remainder = next.slice(split[1].length).trim();
      }
      joined.push(`${line} ${continuation}`.replace(/\s+/g, " ").trim());
      if (remainder) joined.push(remainder);
      i = nextIndex;
      continue;
    }

    const wrappedTitle =
      /^[A-Z][A-Za-z]+(?:\s+[A-Z][A-Za-z]+)*$/.test(line) &&
      /^[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*$/.test(next) &&
      line.split(/\s+/).length <= 4 &&
      next.split(/\s+/).length <= 3 &&
      next.length < 40;

    if (wrappedTitle) {
      joined.push(`${line} ${next}`);
      i = nextIndex;
      continue;
    }

    const danglingTitle =
      line.length <= 42 &&
      !line.includes(":") &&
      !/[.!?]$/.test(line) &&
      !/^\d{1,2}\.\s+/.test(line) &&
      line.split(/\s+/).length <= 6 &&
      /^[A-Z]/.test(line) &&
      next &&
      /^[A-Z]/.test(next);

    if (danglingTitle) {
      joined.push(`${line} ${next}`.replace(/\s+/g, " ").trim());
      i = nextIndex;
      continue;
    }

    joined.push(lines[i]);
  }

  return joined.join("\n");
}

function joinWrappedPdfLines(text: string): string {
  const lines = text.split("\n");
  const merged: string[] = [];

  for (const rawLine of lines) {
    const line = rawLine.replace(/[ \t]+$/g, "");
    const previous = merged[merged.length - 1];
    if (
      previous &&
      line &&
      !/^[-=•*#]/.test(line) &&
      !isSectionHeading(line) &&
      !isSectionHeading(previous) &&
      !/^[A-Z0-9][A-Z0-9 &/,-]{6,}$/.test(line) &&
      !/[.!?:;]$/.test(previous) &&
      !/^\s*[-*•]\s/.test(line) &&
      /^[a-z0-9([,]/.test(line)
    ) {
      merged[merged.length - 1] = `${previous} ${line.trim()}`;
    } else {
      merged.push(line);
    }
  }

  return merged.join("\n");
}

function dropRepeatedShortLines(text: string): string {
  const lines = text.split("\n");
  const counts = new Map<string, number>();
  for (const line of lines) {
    const key = line.trim();
    if (key.length >= 8 && key.length <= 80) {
      counts.set(key, (counts.get(key) || 0) + 1);
    }
  }

  const repeated = new Set(
    [...counts.entries()].filter(([, count]) => count >= 6).map(([line]) => line)
  );
  if (repeated.size === 0) return text;

  return lines.filter((line) => !repeated.has(line.trim())).join("\n");
}

function splitIntoSections(text: string): Array<{ heading: string | null; body: string }> {
  const lines = text.split("\n");
  const sections: Array<{ heading: string | null; body: string }> = [];
  let heading: string | null = null;
  let body: string[] = [];

  const flush = () => {
    const content = body.join("\n").trim();
    if (content) sections.push({ heading, body: content });
    body = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    const next = lines[i + 1]?.trim() || "";
    const markdownHeading = trimmed.match(/^#{1,6}\s+(.+)$/);
    const underlined =
      trimmed.length > 2 &&
      trimmed.length < 120 &&
      /^(=|-){3,}$/.test(next);

    if (markdownHeading) {
      flush();
      heading = markdownHeading[1].trim();
      continue;
    }
    if (underlined) {
      flush();
      heading = trimmed;
      i += 1;
      continue;
    }
    if (isSectionHeading(trimmed)) {
      flush();
      heading = trimmed.replace(/:$/, "");
      continue;
    }

    body.push(line);
  }

  flush();
  return sections.length > 0 ? sections : [{ heading: null, body: text }];
}

function mergeTinySections(
  sections: Array<{ heading: string | null; body: string }>
): Array<{ heading: string | null; body: string }> {
  const merged: Array<{ heading: string | null; body: string }> = [];

  for (const section of sections) {
    const content = section.heading ? `${section.heading}\n\n${section.body}` : section.body;
    if (merged.length > 0 && getTokenCount(content) < RAG_MIN_CHUNK_TOKENS) {
      const previous = merged[merged.length - 1];
      previous.body = `${previous.body}\n\n${content}`.trim();
      continue;
    }
    merged.push({ heading: section.heading, body: section.body });
  }

  return merged.length > 0 ? merged : sections;
}

function packBlocks(text: string, maxTokens: number, overlapTokens: number): string[] {
  const blocks = glueQuestions(
    text
      .split(/\n{2,}/)
      .map((block) => block.trim())
      .filter(Boolean),
    maxTokens
  );

  const chunks: string[] = [];
  let current = "";

  const pushCurrent = () => {
    if (current.trim()) chunks.push(current.trim());
    if (overlapTokens > 0 && current.trim()) {
      current = overlapTail(current, overlapTokens);
    } else {
      current = "";
    }
  };

  for (const block of blocks) {
    const candidate = current ? `${current}\n\n${block}` : block;
    if (getTokenCount(candidate) <= maxTokens) {
      current = candidate;
      continue;
    }

    if (current) pushCurrent();

    if (getTokenCount(block) <= maxTokens) {
      current = current ? `${current}\n\n${block}` : block;
      if (getTokenCount(current) > maxTokens) {
        pushCurrent();
        current = block;
      }
    } else {
      for (const piece of splitLongBlock(block, maxTokens, overlapTokens)) {
        const withOverlap = current ? `${current}\n\n${piece}` : piece;
        if (getTokenCount(withOverlap) <= maxTokens) {
          current = withOverlap;
        } else {
          if (current) chunks.push(current.trim());
          current = piece;
        }
      }
    }
  }

  if (current.trim()) chunks.push(current.trim());
  return chunks.length > 0 ? chunks : [text];
}

function splitLongBlock(text: string, maxTokens: number, overlapTokens: number): string[] {
  const sentences = text.match(/[^.!?]+[.!?]+\s*|.+$/g) || [text];
  const chunks: string[] = [];
  let current = "";

  for (const sentence of sentences) {
    const piece = sentence.trim();
    if (!piece) continue;
    const candidate = current ? `${current} ${piece}` : piece;
    if (getTokenCount(candidate) <= maxTokens) {
      current = candidate;
      continue;
    }
    if (current) chunks.push(current.trim());
    if (getTokenCount(piece) <= maxTokens) {
      current = piece;
    } else {
      chunks.push(...hardSplitByTokens(piece, maxTokens, overlapTokens));
      current = "";
    }
  }

  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

function hardSplitByTokens(text: string, maxTokens: number, overlapTokens: number): string[] {
  const tokens = encode(text);
  if (tokens.length <= maxTokens) return [text.trim()];

  const chunks: string[] = [];
  let position = 0;
  const step = Math.max(1, maxTokens - overlapTokens);

  while (position < tokens.length) {
    const slice = tokens.slice(position, position + maxTokens);
    const chunk = decode(slice).trim();
    if (chunk) chunks.push(chunk);
    position += step;
  }

  return chunks;
}

function overlapTail(text: string, overlapTokens: number): string {
  const sentences = text.match(/[^.!?]+[.!?]+/g);
  if (sentences && sentences.length > 0) {
    let tail = "";
    for (let i = sentences.length - 1; i >= 0; i--) {
      const candidate = `${sentences[i].trim()}${tail ? ` ${tail}` : ""}`;
      if (tail && getTokenCount(candidate) > overlapTokens) break;
      tail = candidate;
      if (getTokenCount(tail) >= overlapTokens) break;
    }
    if (tail) return tail;
  }

  try {
    const tokens = encode(text);
    if (tokens.length <= overlapTokens) return text;
    return decode(tokens.slice(-overlapTokens)).trim();
  } catch {
    return text.slice(-overlapTokens * 4);
  }
}

function stripTags(value: string): string {
  return value.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
}

function decodeHtmlEntities(value: string): string {
  return value
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, code) => {
      const n = Number(code);
      return n >= 32 && n < 0x110000 ? String.fromCharCode(n) : " ";
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => {
      const n = parseInt(code, 16);
      return n >= 32 && n < 0x110000 ? String.fromCharCode(n) : " ";
    });
}
