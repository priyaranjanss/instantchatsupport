import test from "node:test";
import assert from "node:assert/strict";
import { cleanSummary, fallbackSummary, transcriptForSummary } from "../lib/handoff-summary";

test("fallback quotes the visitor's last messages", () => {
  const lines = [
    { sender: "BOT", content: "Hi! How can I help?" },
    { sender: "USER", content: "order 1042 nahi aaya" },
    { sender: "BOT", content: "Let me check." },
    { sender: "USER", content: "agent se baat karao" },
  ];
  assert.equal(fallbackSummary(lines), 'The visitor wrote: "order 1042 nahi aaya", then "agent se baat karao"');
  assert.equal(fallbackSummary([]), "The visitor has not written anything yet.");
});

test("model output is trimmed to plain short lines", () => {
  assert.equal(cleanSummary("- **Wants** a refund\n- Order #1042\n\n- AI said 5-7 days\n- extra\n- more"), "Wants a refund\nOrder #1042\nAI said 5-7 days\nextra");
  assert.equal(cleanSummary(""), null);
  assert.equal(cleanSummary("ok"), null);
});

test("transcript labels who said what", () => {
  assert.equal(
    transcriptForSummary([{ sender: "USER", content: "hi  there" }, { sender: "AGENT", content: "hello" }, { sender: "BOT", content: "" }]),
    "Visitor: hi there\nTeam: hello"
  );
});
