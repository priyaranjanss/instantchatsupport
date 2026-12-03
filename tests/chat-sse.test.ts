import assert from "node:assert/strict";
import { test } from "node:test";
import { NextRequest } from "next/server";
import { openFlushedChatSse } from "../lib/chat-sse";
import { withDeadline } from "../lib/embeddings";

test("the ready event is readable before any later write", async () => {
  const sse = openFlushedChatSse(
    new NextRequest("https://app.example/api/ai/chat", { headers: { origin: "https://shop.example" } }),
    { websiteUrl: null, domains: [] }
  );
  assert.equal(sse.response.headers.get("content-type"), "text/event-stream; charset=utf-8");
  assert.equal(sse.response.headers.get("access-control-allow-origin"), "https://shop.example");
  const reader = sse.response.body!.getReader();
  const first = await reader.read();
  const text = new TextDecoder().decode(first.value);
  assert.match(text, /"type":"ready"/);
  sse.send({ type: "delta", text: "Hi" });
  const second = await reader.read();
  assert.match(new TextDecoder().decode(second.value), /"text":"Hi"/);
  sse.close();
});

test("a deadline rejects work that does not finish", async () => {
  await assert.rejects(withDeadline(new Promise(() => {}), 30, "embedding timeout"), /embedding timeout/);
  assert.equal(await withDeadline(Promise.resolve("ok"), 50), "ok");
});
