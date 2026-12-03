import assert from "node:assert/strict";
import { test } from "node:test";
import { REPLY_OPTIONS_MARK, replyOptionsDirective, takeReplyOptions } from "../lib/reply-options";

test("an answer without a block has no suggestions", () => {
  const result = takeReplyOptions("We are open Monday to Friday.");
  assert.equal(result.text, "We are open Monday to Friday.");
  assert.deepEqual(result.options, []);
});

test("the block is removed and at most three options are kept", () => {
  const result = takeReplyOptions([
    "I can help with that.",
    REPLY_OPTIONS_MARK,
    "Track an order",
    "",
    "- Ask about returns",
    "Track an order",
    "Talk to a person",
    "Something that should not be a fourth option",
  ].join("\n"));
  assert.equal(result.text, "I can help with that.");
  assert.deepEqual(result.options, ["Track an order", "Ask about returns", "Talk to a person"]);
});

test("a block with no answer is dropped", () => {
  const result = takeReplyOptions(`${REPLY_OPTIONS_MARK}\nTrack an order`);
  assert.equal(result.text, "");
  assert.deepEqual(result.options, []);
});

test("over-long lines and nested markers are not offered", () => {
  const result = takeReplyOptions([
    "Here are the choices.",
    REPLY_OPTIONS_MARK,
    "x".repeat(81),
    "[[nested]]",
    "Yes",
  ].join("\n"));
  assert.deepEqual(result.options, ["Yes"]);
});

test("the prompt asks for zero to three options and no starter list", () => {
  const text = replyOptionsDirective();
  assert.match(text, /0 to 3/);
  assert.match(text, /Most answers should have none/);
  assert.equal(text.includes("I have a question"), false);
});
