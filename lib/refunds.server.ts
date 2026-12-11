import { prisma } from "@/lib/prisma";
import { getRazorpay } from "@/lib/razorpay";
import { allocateCreditNoteNumber, computeGst } from "@/lib/invoice";
import { refundLines, totalRefundPaise, type RefundLine } from "@/lib/refund-math";

export type RefundOutcome = {
  /** Paise Razorpay accepted for refund in this call (or earlier calls). */
  refundedPaise: number;
  /** Paise that could not be refunded yet and are queued for a retry. */
  failedPaise: number;
  lines: Array<{ paymentId: string; amountPaise: number; status: "PROCESSED" | "FAILED"; creditNoteNumber: string | null }>;
};

const STALE_PENDING_MS = 10 * 60 * 1000;

/**
 * Refunds the unused part of every payment that has not run out yet, back to
 * the card or UPI account it came from. Safe to call again: each payment gets at
 * most one refund. A refund row is written before Razorpay is called, and its id
 * is sent as the Razorpay receipt, so a crash between the two is found on the
 * next try instead of refunding twice.
 */
export async function refundUnusedTime(userId: string, now = new Date()): Promise<RefundOutcome> {
  const [payments, subscription] = await Promise.all([
    prisma.payment.findMany({
      where: { userId, currency: "INR", periodEnd: { gt: now } },
      orderBy: { periodStart: "asc" },
    }),
    prisma.subscription.findUnique({
      where: { userId },
      select: { gstin: true, billingState: true, billingCountry: true },
    }),
  ]);

  const lines = refundLines(
    payments.map((p) => ({ id: p.id, amountPaise: p.amountPaise, periodStart: p.periodStart, periodEnd: p.periodEnd })),
    now
  );
  const byId = new Map(payments.map((p) => [p.id, p]));
  const outcome: RefundOutcome = { refundedPaise: 0, failedPaise: 0, lines: [] };

  for (const line of lines) {
    const payment = byId.get(line.paymentId);
    if (!payment) continue;
    const result = await refundOneLine(userId, payment.razorpayPaymentId, line, subscription);
    outcome.lines.push(result);
    if (result.status === "PROCESSED") outcome.refundedPaise += result.amountPaise;
    else outcome.failedPaise += result.amountPaise;
  }
  return outcome;
}

async function refundOneLine(
  userId: string,
  razorpayPaymentId: string,
  line: RefundLine,
  buyer: { gstin: string | null; billingState: string | null; billingCountry: string | null } | null
): Promise<RefundOutcome["lines"][number]> {
  const gst = computeGst(line.amountPaise, {
    buyerGstin: buyer?.gstin,
    buyerState: buyer?.billingState,
    buyerCountry: buyer?.billingCountry,
  });

  let row = await prisma.refund.findUnique({ where: { paymentId: line.paymentId } });
  if (row?.status === "PROCESSED") {
    return { paymentId: line.paymentId, amountPaise: row.amountPaise, status: "PROCESSED", creditNoteNumber: row.creditNoteNumber };
  }
  if (row?.status === "PENDING" && Date.now() - row.updatedAt.getTime() < STALE_PENDING_MS) {
    // Another request is refunding this payment right now.
    return { paymentId: line.paymentId, amountPaise: row.amountPaise, status: "FAILED", creditNoteNumber: null };
  }

  if (!row) {
    try {
      row = await prisma.refund.create({
        data: {
          userId,
          paymentId: line.paymentId,
          razorpayPaymentId,
          amountPaise: line.amountPaise,
          taxPaise: gst.taxPaise,
          cgstPaise: gst.cgstPaise,
          sgstPaise: gst.sgstPaise,
          igstPaise: gst.igstPaise,
          supplyType: gst.supplyType,
          unusedFrom: line.unusedFrom,
        },
      });
    } catch {
      // A racing request created it first.
      return { paymentId: line.paymentId, amountPaise: line.amountPaise, status: "FAILED", creditNoteNumber: null };
    }
  } else {
    row = await prisma.refund.update({ where: { id: row.id }, data: { status: "PENDING", error: null } });
  }

  try {
    const razorpay = getRazorpay();
    // A refund Razorpay already made for this row (crash after the call) is reused.
    // If this lookup fails, nothing is refunded: better a retry than a double refund.
    const existing = await razorpay.payments
      .fetchMultipleRefund(razorpayPaymentId, { count: 100 })
      .then((list) => list.items.find((item) => item.receipt === row!.id) ?? null);
    const refund =
      existing ??
      (await razorpay.payments.refund(razorpayPaymentId, {
        amount: row.amountPaise,
        speed: "normal",
        receipt: row.id,
        notes: { reason: "Pro-rata refund on cancellation", userId },
      }));
    const creditNoteNumber = row.creditNoteNumber ?? (await allocateCreditNoteNumber());
    await prisma.refund.update({
      where: { id: row.id },
      data: { status: "PROCESSED", razorpayRefundId: String(refund.id), creditNoteNumber, error: null },
    });
    return { paymentId: line.paymentId, amountPaise: row.amountPaise, status: "PROCESSED", creditNoteNumber };
  } catch (error) {
    const message = error instanceof Error ? error.message : JSON.stringify(error);
    await prisma.refund
      .update({ where: { id: row.id }, data: { status: "FAILED", error: message.slice(0, 500) } })
      .catch(() => null);
    console.error("Refund failed:", row.id, message);
    return { paymentId: line.paymentId, amountPaise: row.amountPaise, status: "FAILED", creditNoteNumber: null };
  }
}

/** What a cancel would refund right now, for the confirm dialog. Reads only. */
export async function previewRefund(userId: string, now = new Date()): Promise<number> {
  const payments = await prisma.payment.findMany({
    where: { userId, currency: "INR", periodEnd: { gt: now } },
    select: { id: true, amountPaise: true, periodStart: true, periodEnd: true },
  });
  const done = await prisma.refund.findMany({
    where: { paymentId: { in: payments.map((p) => p.id) }, status: "PROCESSED" },
    select: { paymentId: true },
  });
  const refunded = new Set(done.map((r) => r.paymentId));
  return totalRefundPaise(refundLines(payments.filter((p) => !refunded.has(p.id)), now));
}

/** Retries every failed or stuck refund. Used by the super-admin retry action. */
export async function retryFailedRefunds(): Promise<{ retried: number; processed: number }> {
  const stuck = await prisma.refund.findMany({
    where: {
      OR: [
        { status: "FAILED" },
        { status: "PENDING", updatedAt: { lt: new Date(Date.now() - STALE_PENDING_MS) } },
      ],
    },
    take: 50,
  });
  let processed = 0;
  for (const row of stuck) {
    const buyer = row.userId
      ? await prisma.subscription.findUnique({
          where: { userId: row.userId },
          select: { gstin: true, billingState: true, billingCountry: true },
        })
      : null;
    const result = await refundOneLine(
      row.userId ?? "",
      row.razorpayPaymentId,
      { paymentId: row.paymentId, amountPaise: row.amountPaise, unusedFrom: row.unusedFrom },
      buyer
    );
    if (result.status === "PROCESSED") processed += 1;
  }
  return { retried: stuck.length, processed };
}
