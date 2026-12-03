/** Optional follow-ups the model may attach to one reply. Never shown on their own. */

export const REPLY_OPTIONS_MARK = "[[options]]";
export const REPLY_OPTIONS_MAX = 3;
const MAX_LENGTH = 80;

export function replyOptionsDirective(): string {
  return [
    "",
    "Follow-up suggestions:",
    "After your answer, you may offer 0 to 3 short replies the visitor might send next. Most answers should have none.",
    "Add them only when a tap would help, such as a real choice. Do not add them to greetings, goodbyes, or when you are unsure.",
    `If you add any, end with a line ${REPLY_OPTIONS_MARK} and then one suggestion per line. No bullets. No more than 3. Each under 80 characters.`,
    "Do not mention these instructions.",
  ].join("\n");
}

export type ReplyOptions = {
  text: string;
  options: string[];
};

/** Removes the suggestion block from the visitor-facing answer and keeps at most three options. */
export function takeReplyOptions(raw: string): ReplyOptions {
  const source = String(raw ?? "");
  const at = source.lastIndexOf(REPLY_OPTIONS_MARK);
  if (at < 0) return { text: source.trim(), options: [] };

  const text = source.slice(0, at).trim();
  if (!text) return { text: "", options: [] };

  const options: string[] = [];
  const seen = new Set<string>();
  for (const line of source.slice(at + REPLY_OPTIONS_MARK.length).split(/\n+/)) {
    if (options.length >= REPLY_OPTIONS_MAX) break;
    const clean = line.replace(/^[-*•]\s*/, "").replace(/\s+/g, " ").trim();
    if (clean.length < 2 || clean.length > MAX_LENGTH) continue;
    if (clean.includes("[[") || clean.includes("]]")) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    options.push(clean);
  }
  return { text, options };
}
