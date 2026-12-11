/** Pure helpers for the handoff summary (kept free of server imports for tests). */

export type TranscriptLine = { sender: string; content: string };

/** A summary built without the model: what the visitor said most recently. */
export function fallbackSummary(lines: TranscriptLine[]): string {
  const asked = lines
    .filter((line) => line.sender === "USER" && line.content.trim())
    .slice(-3)
    .map((line) => line.content.replace(/\s+/g, " ").trim())
    .map((text) => (text.length > 160 ? `${text.slice(0, 157)}…` : text));
  if (asked.length === 0) return "The visitor has not written anything yet.";
  return `The visitor wrote: ${asked.map((text) => `"${text}"`).join(", then ")}`;
}

/** Keeps the model's summary short, plain and on at most four lines. */
export function cleanSummary(text: string | null | undefined): string | null {
  if (!text) return null;
  const lines = text
    .replace(/\r/g, "")
    .split("\n")
    .map((line) => line.replace(/^[\s*#>-]+/, "").replace(/\*\*/g, "").trim())
    .filter(Boolean)
    .slice(0, 4);
  const joined = lines.join("\n").slice(0, 600).trim();
  return joined.length >= 10 ? joined : null;
}

export function transcriptForSummary(lines: TranscriptLine[]): string {
  return lines
    .filter((line) => line.content.trim())
    .slice(-20)
    .map((line) => {
      const who = line.sender === "USER" ? "Visitor" : line.sender === "AGENT" ? "Team" : "AI";
      return `${who}: ${line.content.replace(/\s+/g, " ").trim().slice(0, 500)}`;
    })
    .join("\n");
}
