import test from "node:test";
import assert from "node:assert/strict";
import { COD_META_KEY, detectActionIntent, idempotencyKey, planAction, planUndo, validateAddress } from "../lib/store-actions";

const cod = { id: 77, number: "1042", status: "processing", payment_method: "cod", meta_data: [] };

test("confirm COD: only open COD orders, once", () => {
  const plan = planAction("confirm_cod", cod);
  assert.equal(plan.ok, true);
  if (plan.ok) {
    assert.equal(plan.writes.length, 2);
    assert.deepEqual(Object.keys(plan.after), [COD_META_KEY]);
  }
  assert.equal(planAction("confirm_cod", { ...cod, payment_method: "razorpay" }).ok, false);
  assert.equal(planAction("confirm_cod", { ...cod, status: "completed" }).ok, false);
  assert.equal(planAction("confirm_cod", { ...cod, meta_data: [{ key: COD_META_KEY, value: "2026-12-11" }] }).ok, false);
});

test("hold: pending or processing only; undo restores the old status unless it changed again", () => {
  const plan = planAction("hold_order", cod);
  assert.equal(plan.ok && plan.before.status, "processing");
  assert.equal(planAction("hold_order", { ...cod, status: "completed" }).ok, false);
  const undo = planUndo("hold_order", { status: "processing" }, { ...cod, status: "on-hold" });
  assert.equal(undo.ok && (undo.writes[0] as unknown as { body: { status: string } }).body.status, "processing");
  assert.equal(planUndo("hold_order", { status: "processing" }, { ...cod, status: "completed" }).ok, false);
});

test("address change: before shipping only, validated, reversible", () => {
  const address = { first_name: "Asha", last_name: "Rao", address_1: "12 MG Road", city: "Pune", state: "MH", postcode: "411001" };
  const plan = planAction("update_shipping_address", { ...cod, shipping: { first_name: "Asha", address_1: "Old 1", city: "Pune", postcode: "411002" } }, { address });
  assert.equal(plan.ok, true);
  assert.equal(
    planAction("update_shipping_address", { ...cod, meta_data: [{ key: "_tracking_number", value: "AWB123" }] }, { address }).ok,
    false
  );
  assert.equal(planAction("update_shipping_address", { ...cod, status: "completed" }, { address }).ok, false);
  assert.equal(validateAddress({ ...address, postcode: "41100" }).ok, false);
  assert.equal(validateAddress({ ...address, first_name: "" }).ok, false);
  if (plan.ok) {
    const undo = planUndo("update_shipping_address", plan.before, cod);
    assert.equal(undo.ok, true);
  }
});

test("the same request always has the same idempotency key", () => {
  const a = idempotencyKey("bot", "update_shipping_address", 77, { address: { city: "Pune", postcode: "411001" } });
  const b = idempotencyKey("bot", "update_shipping_address", 77, { address: { postcode: "411001", city: "Pune" } });
  const c = idempotencyKey("bot", "update_shipping_address", 78, { address: { postcode: "411001", city: "Pune" } });
  assert.equal(a, b);
  assert.notEqual(a, c);
});

test("visitor intents in English and Hinglish", () => {
  assert.equal(detectActionIntent("yes please confirm my COD order"), "confirm_cod");
  assert.equal(detectActionIntent("haan COD confirm hai"), "confirm_cod");
  assert.equal(detectActionIntent("please hold my order"), "hold_order");
  assert.equal(detectActionIntent("order abhi mat bhejo"), "hold_order");
  assert.equal(detectActionIntent("don't ship it yet"), "hold_order");
  assert.equal(detectActionIntent("where is my order"), null);
  assert.equal(detectActionIntent("is COD available?"), null);
  assert.equal(detectActionIntent("ok, is cash on delivery available?"), null);
});
