import test from "node:test";
import assert from "node:assert/strict";
import { refundLines, totalRefundPaise, formatRupees } from "../lib/refund-math";

const DAY = 24 * 60 * 60 * 1000;
const start = new Date("2026-12-01T00:00:00Z");
const end = new Date(start.getTime() + 30 * DAY);

test("the unused share of the current period comes back, rounded down", () => {
  const now = new Date(start.getTime() + 10 * DAY);
  const lines = refundLines([{ id: "p1", amountPaise: 59900, periodStart: start, periodEnd: end }], now);
  assert.equal(lines.length, 1);
  assert.equal(lines[0].amountPaise, Math.floor((59900 * 20) / 30));
  assert.equal(lines[0].unusedFrom.getTime(), now.getTime());
});

test("a period paid in advance is refunded in full; a finished one is not", () => {
  const now = new Date(start.getTime() + 10 * DAY);
  const next = new Date(end.getTime() + 30 * DAY);
  const lines = refundLines(
    [
      { id: "old", amountPaise: 59900, periodStart: new Date(start.getTime() - 30 * DAY), periodEnd: start },
      { id: "now", amountPaise: 59900, periodStart: start, periodEnd: end },
      { id: "ahead", amountPaise: 59900, periodStart: end, periodEnd: next },
    ],
    now
  );
  assert.deepEqual(lines.map((l) => l.paymentId), ["now", "ahead"]);
  assert.equal(lines[1].amountPaise, 59900);
  assert.equal(totalRefundPaise(lines), Math.floor((59900 * 20) / 30) + 59900);
});

test("never more than was paid, never under ₹1", () => {
  const before = new Date(start.getTime() - DAY);
  assert.equal(refundLines([{ id: "p", amountPaise: 59900, periodStart: start, periodEnd: end }], before)[0].amountPaise, 59900);
  const almostDone = new Date(end.getTime() - 1000);
  assert.deepEqual(refundLines([{ id: "p", amountPaise: 59900, periodStart: start, periodEnd: end }], almostDone), []);
  assert.deepEqual(refundLines([{ id: "p", amountPaise: 0, periodStart: start, periodEnd: end }], start), []);
});

test("rupees are shown the Indian way", () => {
  assert.equal(formatRupees(399933), "₹3,999.33");
  assert.equal(formatRupees(10000000), "₹1,00,000.00");
});
