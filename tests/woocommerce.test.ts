import assert from "node:assert/strict";
import { test } from "node:test";
import { createWooClient, normalizeStoreUrl, type WooCall, type WooTransportResponse } from "../lib/woocommerce";

const config = { baseUrl: "https://shop.example.com", username: "ck_test", password: "cs_test" };

function scripted(responses: WooTransportResponse[]) {
  const calls: WooCall[] = [];
  const transport = async (call: WooCall) => {
    calls.push(call);
    const next = responses.shift();
    if (!next) throw new Error(`unexpected call ${call.url}`);
    return next;
  };
  return { calls, transport };
}

test("store URLs must be https and must not carry credentials", () => {
  assert.equal(normalizeStoreUrl("shop.example.com"), "https://shop.example.com");
  assert.equal(normalizeStoreUrl("https://shop.example.com/"), "https://shop.example.com");
  assert.equal(normalizeStoreUrl("http://shop.example.com"), null);
  assert.equal(normalizeStoreUrl("https://user:pass@shop.example.com"), null);
  assert.equal(normalizeStoreUrl("not a url"), null);
});

test("order lookup is GET with basic auth and does not follow a redirect", async () => {
  const { calls, transport } = scripted([{ status: 302, ok: false, text: "", location: "https://evil.example/steal" }]);
  const result = await createWooClient(config, transport).getOrder("1001");
  assert.equal(result.ok, false);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://shop.example.com/wp-json/wc/v3/orders/1001");
  assert.equal(calls[0].headers.Authorization, `Basic ${Buffer.from("ck_test:cs_test").toString("base64")}`);
  assert.equal(calls[0].url.includes("cs_test"), false);
  if (!result.ok) assert.equal(result.error.includes("evil.example"), false);
});

test("a missing pretty route falls back to rest_route", async () => {
  const { calls, transport } = scripted([
    { status: 404, ok: false, text: '{"code":"rest_no_route"}' },
    { status: 200, ok: true, text: JSON.stringify({ id: 1001, number: "1001", billing: { email: "a@b.co" } }) },
  ]);
  const result = await createWooClient(config, transport).getOrder("1001");
  assert.equal(result.ok, true);
  assert.equal(calls[1].url.includes("rest_route=%2Fwc%2Fv3%2Forders%2F1001"), true);
  if (result.ok) assert.equal(result.data?.number, "1001");
});

test("email search drops orders that belong to someone else", async () => {
  const { transport } = scripted([{
    status: 200,
    ok: true,
    text: JSON.stringify([
      { id: 1, number: "1", billing: { email: "other@example.com" }, status: "secret-status", total: "9999" },
      { id: 2, number: "2", billing: { email: "buyer@example.com" }, status: "processing", total: "10" },
    ]),
  }]);
  const result = await createWooClient(config, transport).ordersByEmail("buyer@example.com");
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.data.length, 1);
    assert.equal(result.data[0].number, "2");
  }
});

test("product search sends a short GET and refuses a one-character query", async () => {
  const { calls, transport } = scripted([{ status: 200, ok: true, text: "[]" }]);
  const client = createWooClient(config, transport);
  const skipped = await client.searchProducts("a");
  assert.equal(skipped.ok, true);
  assert.equal(calls.length, 0);
  const found = await client.searchProducts("brass lamp");
  assert.equal(found.ok, true);
  assert.match(calls[0].url, /\/products\?/);
  assert.match(calls[0].url, /search=brass\+lamp/);
});
