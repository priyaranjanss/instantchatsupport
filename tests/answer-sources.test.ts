import test from "node:test";
import assert from "node:assert/strict";
import { looksUnanswered, pickAnswerSources, questionKey } from "../lib/answer-sources";

const results = [
  { title: "Shipping policy (Part 1/3)", sourceUrl: "https://shop.example/shipping", metadata: { docId: "d1", parentTitle: "Shipping policy" } },
  { title: "Shipping policy (Part 2/3)", sourceUrl: "https://shop.example/shipping", metadata: { docId: "d1", parentTitle: "Shipping policy" } },
  { title: "Returns FAQ", sourceUrl: "javascript:alert(1)", metadata: { docId: "d2" } },
  { title: "Size guide", sourceUrl: null, metadata: { docId: "d3" } },
];

test("sources name each document once, best first, at most two", () => {
  assert.deepEqual(pickAnswerSources(results, "high", "factual"), [
    { title: "Shipping policy", url: "https://shop.example/shipping" },
    { title: "Returns FAQ", url: null },
  ]);
});

test("no sources for weak matches or small talk", () => {
  assert.deepEqual(pickAnswerSources(results, "low", "factual"), []);
  assert.deepEqual(pickAnswerSources(results, "none", "factual"), []);
  assert.deepEqual(pickAnswerSources(results, "high", "chitchat"), []);
});

test("an I-don't-know reply is spotted", () => {
  assert.equal(looksUnanswered("I'm not sure about that. Would you like to talk to a person?"), true);
  assert.equal(looksUnanswered("I don't have that information right now."), true);
  assert.equal(looksUnanswered("I could not find that in our notes."), true);
  assert.equal(looksUnanswered("We ship to Pune in 3 to 5 days."), false);
});

test("the same question in different words of politeness shares a key", () => {
  assert.equal(questionKey("Hi, do you ship to Pune?"), questionKey("do you ship to pune please"));
  assert.notEqual(questionKey("do you ship to Pune"), questionKey("do you ship to Delhi"));
});
