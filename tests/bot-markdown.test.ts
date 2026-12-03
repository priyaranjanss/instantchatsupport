import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import { renderBotMarkdown } from "../lib/bot-markdown";

const samples = [
  "Hello **there**",
  "Line one\nline two",
  "Intro\n\n- first\n- second **bold**\n\nThanks",
  "1. alpha\n2. beta",
  "1) one\n2) two",
  "* item\n* other",
  "See [docs](https://example.com/a) and [bad](javascript:alert(1))",
  "<script>alert(1)</script>\n- <b>no</b>",
  "",
  "- only",
];

test("bullet lists become ul and numbered lists become ol", () => {
  assert.equal(
    renderBotMarkdown("Take these steps:\n\n- one\n- two"),
    "<p>Take these steps:</p><ul><li>one</li><li>two</li></ul>"
  );
  assert.equal(renderBotMarkdown("1. one\n2. two"), "<ol><li>one</li><li>two</li></ol>");
});

test("bold still works and raw HTML is escaped", () => {
  assert.match(renderBotMarkdown("A **bold** word"), /<strong>bold<\/strong>/);
  const unsafe = renderBotMarkdown("<img src=x onerror=alert(1)>");
  assert.equal(unsafe.includes("<img"), false);
  assert.match(unsafe, /&lt;img/);
  const link = renderBotMarkdown("[x](javascript:alert(1))");
  assert.equal(link.includes("javascript:"), false);
});

test("the widget uses the same renderer", () => {
  const source = fs.readFileSync("public/widget.js", "utf8");
  const start = source.indexOf("function parseMarkdown(text) {");
  const end = source.indexOf("\n  function getBrowserId()", start);
  assert.ok(start > 0 && end > start);
  const body = source.slice(start, end);
  const parseMarkdown = new Function(
    `${body}\nreturn parseMarkdown;`
  )() as (text: string) => string;

  for (const sample of samples) {
    assert.equal(parseMarkdown(sample), renderBotMarkdown(sample), sample);
  }
});
