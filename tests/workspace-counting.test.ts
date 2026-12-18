import test from "node:test";
import assert from "node:assert/strict";
import {
  canChangeCounting,
  countsAsReal,
  isPayingSubscription,
  parseCountingUpdate,
} from "../lib/workspace-counting";

test("customer workspaces count as real until marked as testing", () => {
  assert.equal(countsAsReal({ role: "ADMIN" }), true);
  assert.equal(countsAsReal({ role: "ADMIN", excludedFromCounts: null }), true);
  assert.equal(countsAsReal({ role: "ADMIN", excludedFromCounts: false }), true);
  assert.equal(countsAsReal({ role: "ADMIN", excludedFromCounts: true }), false);
});

test("super admins are always testing and cannot be switched", () => {
  assert.equal(countsAsReal({ role: "SUPER_ADMIN" }), false);
  assert.equal(countsAsReal({ role: "SUPER_ADMIN", excludedFromCounts: false }), false);
  assert.equal(canChangeCounting({ role: "SUPER_ADMIN" }), false);
  assert.equal(canChangeCounting({ role: "ADMIN" }), true);
});

test("only a running paid plan with a Razorpay payment is paying", () => {
  const now = Date.parse("2026-12-18T00:00:00Z");
  const future = "2027-01-18T00:00:00Z";
  const past = "2026-12-01T00:00:00Z";

  assert.equal(isPayingSubscription(null, now), false);
  // An active Free plan is not paying (the old overview counted these).
  assert.equal(isPayingSubscription({ plan: "FREE", status: "ACTIVE" }, now), false);
  // A no-card trial is not paying.
  assert.equal(isPayingSubscription({ plan: "STARTER", status: "TRIALING", currentPeriodEnd: future }, now), false);
  // A paid plan with no payment on record is not paying.
  assert.equal(isPayingSubscription({ plan: "STARTER", status: "ACTIVE", currentPeriodEnd: future }, now), false);

  const paid = { plan: "STARTER", status: "ACTIVE", currentPeriodEnd: future, razorpayPaymentId: "pay_1" };
  assert.equal(isPayingSubscription(paid, now), true);
  assert.equal(isPayingSubscription({ ...paid, currentPeriodEnd: past }, now), false);
  assert.equal(isPayingSubscription({ ...paid, status: "CANCELED" }, now), true);
  assert.equal(isPayingSubscription({ ...paid, status: "CANCELED", currentPeriodEnd: null }, now), false);
  assert.equal(isPayingSubscription({ ...paid, status: "PAST_DUE" }, now), false);
});

test("the switch only takes true or false", () => {
  assert.deepEqual(parseCountingUpdate({ countAsReal: true }), { countAsReal: true });
  assert.deepEqual(parseCountingUpdate({ countAsReal: false }), { countAsReal: false });
  assert.equal(parseCountingUpdate({ countAsReal: "false" }), null);
  assert.equal(parseCountingUpdate({}), null);
  assert.equal(parseCountingUpdate(null), null);
});
