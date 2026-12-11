import test from "node:test";
import assert from "node:assert/strict";
import { isOnSite, normalizePageUrl, pageIsGone } from "../lib/wp-sync";

test("new pages are accepted only from the chatbot's own site", () => {
  assert.equal(isOnSite("https://www.shop.example/new-product/", ["https://shop.example"]), true);
  assert.equal(isOnSite("https://shop.example/a", [null, "shop.example"]), true);
  assert.equal(isOnSite("https://evil.example/a", ["https://shop.example"]), false);
  assert.equal(isOnSite("https://shop.example.evil.example/a", ["https://shop.example"]), false);
  assert.equal(isOnSite("not a url", ["https://shop.example"]), false);
});

test("only 404 and 410 count as gone", () => {
  assert.equal(pageIsGone("Failed to fetch URL content (Status: 404)"), true);
  assert.equal(pageIsGone("Failed to fetch URL content (Status: 410)"), true);
  assert.equal(pageIsGone("Failed to fetch URL content (Status: 503)"), false);
  assert.equal(pageIsGone("Could not reach that URL"), false);
});

test("page addresses are normalised", () => {
  assert.equal(normalizePageUrl("https://shop.example/a#top"), "https://shop.example/a");
  assert.equal(normalizePageUrl("javascript:alert(1)"), null);
});
