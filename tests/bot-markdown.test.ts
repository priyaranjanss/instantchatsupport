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
  "+ plus\n+ items",
  "Options:\n  - indented\n  - also indented\n   3. three spaces",
  "+91 98765 43210 is not a list",
];

test("bullet lists become ul and numbered lists become ol", () => {
  assert.equal(
    renderBotMarkdown("Take these steps:\n\n- one\n- two"),
    "<p>Take these steps:</p><ul><li>one</li><li>two</li></ul>"
  );
  assert.equal(renderBotMarkdown("1. one\n2. two"), "<ol><li>one</li><li>two</li></ol>");
});

test("plus and indented bullets are lists too", () => {
  assert.equal(renderBotMarkdown("+ one\n+ two"), "<ul><li>one</li><li>two</li></ul>");
  assert.equal(
    renderBotMarkdown("Steps:\n  - one\n  - two"),
    "<p>Steps:</p><ul><li>one</li><li>two</li></ul>"
  );
  assert.equal(renderBotMarkdown("  1. one\n  2. two"), "<ol><li>one</li><li>two</li></ol>");
  assert.equal(renderBotMarkdown("+91 98765 43210"), "<p>+91 98765 43210</p>");
  assert.equal(renderBotMarkdown("    - code-indented"), "<p>    - code-indented</p>");
});

test("both bubbles give lists their markers back", () => {
  for (const file of ["public/widget.js", "app/widget-preview/page.tsx"]) {
    const source = fs.readFileSync(file, "utf8");
    assert.match(source, /\.ics-message-content ul \{ list-style: disc outside; \}/, file);
    assert.match(source, /\.ics-message-content ol \{ list-style: decimal outside; \}/, file);
  }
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
