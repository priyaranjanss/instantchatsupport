import assert from "node:assert/strict";
import { test } from "node:test";
import {
  claimFromTexts,
  claimIsComplete,
  identityFromOrder,
  orderMatchesClaim,
  parseBuyerClaim,
  readWooVisitorToken,
  signWooVisitorToken,
  WOO_ASK_DETAILS,
} from "../lib/woo-verify";

const order = identityFromOrder({
  id: 1001,
  number: "1001",
  billing: { email: "buyer@example.com", phone: "+91 98765 43210", postcode: "560 001" },
});

test("a claim needs an identifier and a second factor", () => {
  assert.equal(claimIsComplete(parseBuyerClaim("where is order 1001")), false);
  assert.equal(claimIsComplete(parseBuyerClaim("buyer@example.com")), false);
  assert.equal(claimIsComplete(parseBuyerClaim("order 1001 last 4 3210")), true);
  assert.equal(claimIsComplete(parseBuyerClaim("buyer@example.com pin 560001")), true);
});

test("order number plus last 4 matches, and a wrong factor does not", () => {
  const good = parseBuyerClaim("Please check order 1001, phone last 4 3210");
  const bad = parseBuyerClaim("order 1001 last 4 0000");
  assert.equal(orderMatchesClaim(order, good), true);
  assert.equal(orderMatchesClaim(order, bad), false);
  assert.equal(bad.last4, "0000");
});

test("email plus delivery PIN matches, and both factors must match when both are given", () => {
  assert.equal(orderMatchesClaim(order, parseBuyerClaim("email buyer@example.com delivery pin 560001")), true);
  const both = parseBuyerClaim("buyer@example.com pin 560001 last 4 0000");
  assert.equal(orderMatchesClaim(order, both), false);
});

test("both identifiers must match when the visitor sends both", () => {
  const mixed = parseBuyerClaim("order 1001 buyer@example.com but also other@example.com");
  // The first email in the message wins; pair it with the right phone.
  const claim = claimFromTexts(["order 1001 other@example.com", "last 4 3210"]);
  assert.equal(claim.email, "other@example.com");
  assert.equal(orderMatchesClaim(order, claim), false);
  assert.equal(orderMatchesClaim(order, { ...mixed, email: "buyer@example.com", last4: "3210", pin: null, orderNumber: "1001" }), true);
});

test("the PIN is not treated as the order number", () => {
  const claim = parseBuyerClaim("order 1001 pin 560001");
  assert.equal(claim.orderNumber, "1001");
  assert.equal(claim.pin, "560001");
});

test("later messages fill in the missing factor", () => {
  const claim = claimFromTexts(["where is order 1001", "the phone ends with 3210"]);
  assert.equal(orderMatchesClaim(order, claim), true);
});

test("email alone never verifies", () => {
  assert.equal(orderMatchesClaim(order, { orderNumber: null, email: "buyer@example.com", last4: null, pin: null }), false);
});

test("signed visitor tokens expire and are bound to one chatbot", () => {
  const now = 1_700_000_000_000;
  const secret = "cs_test_secret";
  const token = signWooVisitorToken({ chatbotId: "bot-1", email: "Buyer@Example.com", exp: 1_700_000_600 }, secret);
  assert.deepEqual(readWooVisitorToken(token, secret, "bot-1", now), { ok: true, email: "buyer@example.com" });
  assert.equal(readWooVisitorToken(token, secret, "bot-2", now).ok, false);
  assert.equal(readWooVisitorToken(token, "other-secret", "bot-1", now).ok, false);
  assert.equal(readWooVisitorToken(`${token}x`, secret, "bot-1", now).ok, false);
  const expired = signWooVisitorToken({ chatbotId: "bot-1", email: "buyer@example.com", exp: 1_600_000_000 }, secret);
  assert.equal(readWooVisitorToken(expired, secret, "bot-1", now).ok, false);
  const tooLong = signWooVisitorToken({ chatbotId: "bot-1", email: "buyer@example.com", exp: 1_700_000_000 + 20 * 60 }, secret);
  assert.equal(readWooVisitorToken(tooLong, secret, "bot-1", now).ok, false);
});

test("the ask-for-details copy does not name a correct value", () => {
  assert.equal(WOO_ASK_DETAILS.includes("3210"), false);
  assert.equal(WOO_ASK_DETAILS.includes("560001"), false);
  assert.match(WOO_ASK_DETAILS, /order number or the checkout email/);
  assert.match(WOO_ASK_DETAILS, /last 4 digits/);
  assert.match(WOO_ASK_DETAILS, /delivery PIN/);
});
