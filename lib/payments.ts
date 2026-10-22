import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { getRazorpay } from "@/lib/razorpay";
import { isPaidPlan, type PaidPlan } from "@/lib/plan-pricing";
import { generateInvoiceForPayment } from "@/lib/invoice";

const PERIOD_MS = 30 * 24 * 60 * 60 * 1000;

export class PaymentError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

export function hmacMatches(payload: string, signature: unknown, secret: string): boolean {
  if (typeof signature !== "string" || !signature) return false;
  const expected = Buffer.from(crypto.createHmac("sha256", secret).update(payload).digest("hex"));
  const given = Buffer.from(signature);
  return expected.length === given.length && crypto.timingSafeEqual(expected, given);
}

async function fetchCapturedPayment(orderId: string, paymentId: string) {
  const razorpay = getRazorpay();
  const [order, fetched] = await Promise.all([
    razorpay.orders.fetch(orderId),
    razorpay.payments.fetch(paymentId),
  ]);
  let payment = fetched;

  if (payment.order_id !== orderId) {
    throw new PaymentError("Payment does not belong to this order");
  }
  if (Number(payment.amount) !== Number(order.amount) || payment.currency !== order.currency) {
    throw new PaymentError("Payment amount does not match the order");
  }

  if (payment.status === "authorized") {
    try {
      payment = await razorpay.payments.capture(paymentId, payment.amount, payment.currency);
    } catch {
      // A concurrent verify/webhook may have captured it first.
      payment = await razorpay.payments.fetch(paymentId);
    }
  }

  if (payment.status !== "captured") {
    throw new PaymentError("Payment has not been completed", 402);
  }

  return { order, payment };
}

async function currentSubscription(userId: string) {
  return prisma.subscription.findUnique({ where: { userId } });
}

interface ApplyOutcome {
  payment: {
    id: string;
    userId: string | null;
    plan: string;
    amountPaise: number;
    currency: string;
    periodStart: Date | null;
    periodEnd: Date | null;
  };
  subscription: any;
}

function computePeriod(existing: any, plan: string, now: Date) {
  const renewing =
    existing &&
    existing.plan === plan &&
    !!existing.razorpayPaymentId &&
    existing.status !== "PAST_DUE" &&
    existing.currentPeriodEnd &&
    existing.currentPeriodEnd > now;
  const periodStart = renewing ? existing.currentPeriodEnd : now;
  const periodEnd = new Date(periodStart.getTime() + PERIOD_MS);
  return { renewing, periodStart, periodEnd };
}

async function ensureInvoiceFor(payment: ApplyOutcome["payment"]) {
  try {
    await generateInvoiceForPayment(payment);
  } catch (error) {
    // An invoice hiccup must never fail a verified payment (or a webhook retry loop).
    console.error("Invoice generation failed for payment", payment.id, error);
  }
}

/**
 * Idempotently grants the plan for a Razorpay payment. Safe to call from both
 * the checkout callback and the webhook, in any order or concurrently.
 */
export async function applyVerifiedPayment(input: {
  orderId: string;
  paymentId: string;
  userId?: string;
}) {
  const { orderId, paymentId, userId } = input;

  const recorded = await prisma.payment.findFirst({
    where: { OR: [{ razorpayPaymentId: paymentId }, { razorpayOrderId: orderId }] },
  });
  if (recorded) {
    if (userId && recorded.userId !== userId) {
      throw new PaymentError("No matching payment session for this order", 404);
    }
    await ensureInvoiceFor(recorded);
    return { plan: recorded.plan, subscription: recorded.userId ? await currentSubscription(recorded.userId) : null, alreadyApplied: true };
  }

  const { order, payment } = await fetchCapturedPayment(orderId, paymentId);
  const notes = (order.notes || {}) as Record<string, unknown>;
  const noteToken = typeof notes.sessionToken === "string" ? notes.sessionToken : null;

  const session = await prisma.paymentSession.findFirst({
    where: {
      OR: [{ razorpayOrderId: orderId }, ...(noteToken ? [{ token: noteToken }] : [])],
    },
  });

  if (
    !session ||
    !isPaidPlan(session.plan) ||
    (userId && session.userId !== userId) ||
    (typeof notes.userId === "string" && notes.userId !== session.userId)
  ) {
    throw new PaymentError("No matching payment session for this order", 404);
  }

  const plan = session.plan as PaidPlan;
  const sessionUserId = session.userId;
  const amountPaise = Number(payment.amount);
  const currency = payment.currency;

  let applied: ApplyOutcome | null = null;

  try {
    const { supportsTransactions } = await import("@/lib/mongo-capability");

    if (await supportsTransactions()) {
      applied = await prisma.$transaction(async (tx) => {
        const claimed = await tx.paymentSession.updateMany({
          where: { id: session.id, status: { not: "COMPLETED" } },
          data: { status: "COMPLETED", razorpayOrderId: orderId },
        });
        if (claimed.count === 0) return null;

        const existing = await tx.subscription.findUnique({ where: { userId: sessionUserId } });
        const now = new Date();
        const { renewing, periodStart, periodEnd } = computePeriod(existing, plan, now);

        const paymentRecord = await tx.payment.create({
          data: {
            userId: sessionUserId,
            plan,
            amountPaise,
            currency,
            razorpayOrderId: orderId,
            razorpayPaymentId: paymentId,
            periodStart,
            periodEnd,
          },
        });

        const data = {
          plan,
          status: "ACTIVE" as const,
          razorpayOrderId: orderId,
          razorpayPaymentId: paymentId,
          currentPeriodStart: renewing ? existing?.currentPeriodStart ?? now : now,
          currentPeriodEnd: periodEnd,
        };

        const subscription = await tx.subscription.upsert({
          where: { userId: sessionUserId },
          update: data,
          create: { userId: sessionUserId, ...data },
        });

        return { payment: paymentRecord, subscription };
      });
    } else {
      applied = await applyWithoutTransaction(session, {
        orderId,
        paymentId,
        plan,
        sessionUserId,
        amountPaise,
        currency,
      });
    }
  } catch (error) {
    // Losing a write conflict to a concurrent apply is fine once the record exists.
    const raced = await prisma.payment.findFirst({ where: { razorpayPaymentId: paymentId } });
    if (!raced) throw error;
  }

  if (applied) {
    await ensureInvoiceFor(applied.payment);
    return { plan, subscription: applied.subscription, alreadyApplied: false };
  }

  const existingPayment = await prisma.payment.findFirst({ where: { razorpayPaymentId: paymentId } });
  if (existingPayment) await ensureInvoiceFor(existingPayment);
  return { plan, subscription: await currentSubscription(sessionUserId), alreadyApplied: true };
}

/**
 * Standalone-Mongo path (no interactive transactions). The session status
 * latch is a single atomic updateMany, which doubles as the idempotency gate;
 * the unique razorpayPaymentId then dedupes concurrent payment.create calls.
 */
async function applyWithoutTransaction(
  session: { id: string },
  ctx: {
    orderId: string;
    paymentId: string;
    plan: PaidPlan;
    sessionUserId: string;
    amountPaise: number;
    currency: string;
  }
): Promise<ApplyOutcome | null> {
  const claimed = await prisma.paymentSession.updateMany({
    where: { id: session.id, status: { not: "COMPLETED" } },
    data: { status: "COMPLETED", razorpayOrderId: ctx.orderId },
  });
  if (claimed.count === 0) return null;

  const existing = await prisma.subscription.findUnique({ where: { userId: ctx.sessionUserId } });
  const now = new Date();
  const { renewing, periodStart, periodEnd } = computePeriod(existing, ctx.plan, now);

  let paymentRecord;
  try {
    paymentRecord = await prisma.payment.create({
      data: {
        userId: ctx.sessionUserId,
        plan: ctx.plan,
        amountPaise: ctx.amountPaise,
        currency: ctx.currency,
        razorpayOrderId: ctx.orderId,
        razorpayPaymentId: ctx.paymentId,
        periodStart,
        periodEnd,
      },
    });
  } catch (error: any) {
    if (error?.code === "P2002") {
      // A concurrent apply already recorded this payment.
      return null;
    }
    throw error;
  }

  const data = {
    plan: ctx.plan,
    status: "ACTIVE" as const,
    razorpayOrderId: ctx.orderId,
    razorpayPaymentId: ctx.paymentId,
    currentPeriodStart: renewing ? existing?.currentPeriodStart ?? now : now,
    currentPeriodEnd: periodEnd,
  };

  const subscription = await prisma.subscription.upsert({
    where: { userId: ctx.sessionUserId },
    update: data,
    create: { userId: ctx.sessionUserId, ...data },
  });

  return { payment: paymentRecord, subscription };
}
