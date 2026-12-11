/**
 * Where an answer came from, and which questions the bot could not answer.
 * Pure functions: the chat route and the tests share them.
 */

export type AnswerSource = { title: string; url: string | null };

type SourceCandidate = {
  title: string;
  sourceUrl?: string | null;
  metadata?: { parentTitle?: string; docId?: string; fileName?: string | null } | null;
};

const MAX_SOURCES = 2;

function documentTitle(candidate: SourceCandidate): string {
  const parent = candidate.metadata?.parentTitle;
  const raw = typeof parent === "string" && parent.trim() ? parent : candidate.title;
  return raw.replace(/\s*\(Part \d+\/\d+\)\s*$/i, "").trim() || "Your knowledge base";
}

function safeUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.toString() : null;
  } catch {
    return null;
  }
}

/**
 * The documents behind an answer, best first, at most two. Shown only when the
 * search was confident; a weak match is not presented as a source.
 */
export function pickAnswerSources(
  results: SourceCandidate[],
  confidence: string,
  mode: string
): AnswerSource[] {
  if (mode !== "factual" || (confidence !== "high" && confidence !== "medium")) return [];
  const seen = new Set<string>();
  const sources: AnswerSource[] = [];
  for (const result of results) {
    const title = documentTitle(result);
    const key = (result.metadata?.docId || title).toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    sources.push({ title: title.slice(0, 120), url: safeUrl(result.sourceUrl) });
    if (sources.length >= MAX_SOURCES) break;
  }
  return sources;
}

const NO_ANSWER =
  /\b(i (do not|don't|dont) (know|have (that|this|the) (information|detail|info))|i('m| am) not sure|i (could not|couldn't|can't|cannot) (find|confirm|answer)|not (mentioned|available) in (the|our|my) (information|knowledge|notes)|i (do not|don't) have (any )?(information|details|data) (on|about)|no information (on|about)|unable to (find|confirm))\b/i;

/** True when a bot reply says, in effect, "I don't know". */
export function looksUnanswered(reply: string): boolean {
  return NO_ANSWER.test(reply || "");
}

/** A stable key so "Do you ship to Pune?" and "do you ship to pune" count as one question. */
export function questionKey(question: string): string {
  return question
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\b(please|pls|plz|hi|hello|hey|sir|madam|ji|kindly)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 160);
}
