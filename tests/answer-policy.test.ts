import assert from "node:assert/strict";
import { test } from "node:test";
import { knowledgeAnswerDirective } from "../lib/answer-policy";

test("a knowledge-backed answer must not add facts the source does not state", () => {
  const text = knowledgeAnswerDirective({
    style: "balanced",
    mode: "factual",
    confidence: "high",
    knowledgeExists: true,
    assistantName: "Ava",
  });
  assert.match(text, /Do not add a number, time period, fee, or condition/);
  assert.match(text, /within 7 days/);
  assert.match(text, /7 business days/);
  assert.match(text, /approval step/);
});
