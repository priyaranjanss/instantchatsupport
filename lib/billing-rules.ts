/**
 * What counts against a plan, in one place.
 *
 * - An AI reply counts only when it is an AI answer. Welcome text, replies to a
 *   bare greeting ("hi", "namaste", "thanks"), handoff notices and error notices
 *   are stored with `billable: false`.
 * - A conversation counts only once the visitor has written in it. A chat that
 *   was opened and abandoned never counts.
 *
 * Older messages have no `billable` field. `{ not: false }` matches them, so
 * history keeps counting the way it always did.
 */

export const BILLABLE_BOT_MESSAGE = { sender: "BOT" as const, billable: { not: false } };
export const COUNTED_CONVERSATION = { firstVisitorMessageAt: { not: null } };

const GREETING_WORDS = [
  "hi", "hii", "hiii", "hello", "helo", "hey", "heya", "hola", "yo",
  "namaste", "namaskar", "namaskaram", "vanakkam", "salaam", "salam", "sat sri akal", "ram ram", "jai shree krishna",
  "good morning", "good afternoon", "good evening", "good night", "gm", "gn",
  "thanks", "thank you", "thank u", "thx", "ty", "thanks a lot", "thank you so much", "dhanyavaad", "dhanyawad", "shukriya",
  "ok", "okay", "okk", "k", "fine", "cool", "great", "nice", "acha", "accha", "theek hai", "thik hai",
  "bye", "goodbye", "see you", "tata", "alvida",
  "sir", "madam", "mam", "ma'am", "bhai", "ji", "there", "team",
];

const FILLER = new Set(["sir", "madam", "mam", "ma'am", "bhai", "ji", "there", "team", "and", "you", "u", "so", "much", "very", "a", "lot"]);

function normalise(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, " ")
    .replace(/[^a-z0-9'\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * True when a visitor message is only a greeting, thanks or sign-off, in
 * English, Hindi or Hinglish, with no question in it. "Hi, where is my order?"
 * is not a greeting.
 */
export function isGreetingOnly(message: unknown): boolean {
  if (typeof message !== "string") return false;
  if (/\?/.test(message)) return false;
  const text = normalise(message);
  if (!text || text.length > 60) return false;

  let rest = ` ${text} `;
  // Longest phrases first so "thank you so much" is removed before "thank you".
  for (const phrase of [...GREETING_WORDS].sort((a, b) => b.length - a.length)) {
    rest = rest.split(` ${phrase} `).join(" ");
    rest = rest.split(` ${phrase} `).join(" ");
  }
  const left = rest.trim().split(" ").filter((word) => word && !FILLER.has(word));
  return left.length === 0;
}

export const USAGE_THRESHOLDS = [80, 100] as const;

/**
 * Thresholds (in percent) crossed when a counter moves from `before` to `after`
 * on a cap of `max`. Unlimited caps (-1 or 0) cross nothing.
 */
export function crossedThresholds(before: number, after: number, max: number): number[] {
  if (!max || max < 0 || after <= before) return [];
  return USAGE_THRESHOLDS.filter((pct) => {
    const line = Math.ceil((max * pct) / 100);
    return before < line && after >= line;
  });
}

/** "2026-12" for the calendar month the limits reset on. */
export function usagePeriod(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}
