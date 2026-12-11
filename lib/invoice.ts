import { prisma } from "@/lib/prisma";

const GST_RATE = 0.18;

export type SupplyType = "INTRA" | "INTER" | "EXPORT" | "UNREGISTERED";

export interface GstBreakup {
  supplyType: SupplyType;
  taxPaise: number;
  cgstPaise: number;
  sgstPaise: number;
  igstPaise: number;
}

/**
 * Prices are GST-inclusive: tax = gross × 18/118, rounded once on the total so
 * the breakup always sums back to the exact charged amount.
 */
export function computeGst(
  grossInclusivePaise: number,
  opts: {
    buyerGstin?: string | null;
    buyerState?: string | null;
    buyerCountry?: string | null;
  }
): GstBreakup {
  const country = (opts.buyerCountry || "India").trim().toLowerCase();
  const isIndia = country === "india" || country === "in";
  const gstin = (opts.buyerGstin || "").trim().toUpperCase();
  const registered = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(gstin);

  if (!isIndia || !registered) {
    return { supplyType: isIndia ? "UNREGISTERED" : "EXPORT", taxPaise: 0, cgstPaise: 0, sgstPaise: 0, igstPaise: 0 };
  }

  const taxPaise = Math.round(grossInclusivePaise * GST_RATE / (1 + GST_RATE));

  const companyStateCode = (process.env.COMPANY_GST_STATE || (process.env.COMPANY_GSTIN || "").slice(0, 2)).trim();
  const buyerStateCode = gstin.slice(0, 2);
  const buyerStateHint = (opts.buyerState || "").trim();
  // Treat as intra-state when either the GSTIN prefix or the collected billing
  // state matches the company's registered state.
  const intra =
    (!!companyStateCode && buyerStateCode === companyStateCode) ||
    (!!companyStateCode && !!buyerStateHint && stateToken(buyerStateHint) === stateToken(companyStateCode)) ||
    (!companyStateCode && !buyerStateHint);

  if (intra) {
    const cgstPaise = Math.round(taxPaise / 2);
    return { supplyType: "INTRA", taxPaise, cgstPaise, sgstPaise: taxPaise - cgstPaise, igstPaise: 0 };
  }
  return { supplyType: "INTER", taxPaise, cgstPaise: 0, sgstPaise: 0, igstPaise: taxPaise };
}

function stateToken(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z]/g, "");
}

function fiscalYearSeries(date: Date): string {
  // Indian financial year: 1 April – 31 March, labelled "2026-27"
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const start = month >= 4 ? year : year - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, "0")}`;
}

/** ICS/2026-27/0001 — atomic per-series counter (Mongo findOneAndUpdate upsert). */
export async function allocateInvoiceNumber(date = new Date()): Promise<string> {
  const series = fiscalYearSeries(date);
  const counter = await prisma.invoiceCounter.upsert({
    where: { series },
    update: { seq: { increment: 1 } },
    create: { series, seq: 1 },
  });
  return `ICS/${series}/${String(counter.seq).padStart(4, "0")}`;
}

/** ICS-CN/2026-27/0001 — credit notes for refunds, in their own series. */
export async function allocateCreditNoteNumber(date = new Date()): Promise<string> {
  const series = fiscalYearSeries(date);
  const counter = await prisma.invoiceCounter.upsert({
    where: { series: `CN-${series}` },
    update: { seq: { increment: 1 } },
    create: { series: `CN-${series}`, seq: 1 },
  });
  return `ICS-CN/${series}/${String(counter.seq).padStart(4, "0")}`;
}

export interface InvoiceSourcePayment {
  id: string;
  userId: string | null;
  plan: string;
  amountPaise: number;
  currency: string;
  periodStart: Date | null;
  periodEnd: Date | null;
}

/**
 * Idempotent: one invoice per payment (Invoice.paymentId is unique). Returns
 * the existing invoice when a concurrent caller already created one.
 */
export async function generateInvoiceForPayment(payment: InvoiceSourcePayment) {
  if (!payment.userId) return null;
  if (payment.currency !== "INR") return null;

  const existing = await prisma.invoice.findFirst({ where: { paymentId: payment.id } });
  if (existing) return existing;

  const [subscription, user] = await Promise.all([
    prisma.subscription.findUnique({ where: { userId: payment.userId } }),
    prisma.user.findUnique({ where: { id: payment.userId }, select: { name: true, email: true } }),
  ]);

  const now = new Date();
  const gst = computeGst(payment.amountPaise, {
    buyerGstin: subscription?.gstin,
    buyerState: subscription?.billingState,
    buyerCountry: subscription?.billingCountry,
  });

  const invoiceNumber = await allocateInvoiceNumber(now);

  try {
    return await prisma.invoice.create({
      data: {
        invoiceNumber,
        userId: payment.userId,
        paymentId: payment.id,
        subscriptionId: subscription?.id ?? null,
        plan: payment.plan,
        periodStart: payment.periodStart ?? now,
        periodEnd: payment.periodEnd ?? now,
        grossInclusivePaise: payment.amountPaise,
        taxPaise: gst.taxPaise,
        cgstPaise: gst.cgstPaise,
        sgstPaise: gst.sgstPaise,
        igstPaise: gst.igstPaise,
        supplyType: gst.supplyType,
        gstin: subscription?.gstin ?? null,
        billingName: subscription?.tradeName ?? user?.name ?? null,
        billingAddress: subscription?.billingAddress ?? null,
        billingState: subscription?.billingState ?? null,
        billingCountry: subscription?.billingCountry ?? null,
        companyGstin: process.env.COMPANY_GSTIN || null,
        companyName: process.env.COMPANY_NAME || "ICS",
        companyAddress: process.env.COMPANY_ADDRESS || null,
        issuedAt: now,
      },
    });
  } catch (error: any) {
    // Lost the race against a concurrent webhook/verify — reuse its invoice.
    const raced = await prisma.invoice.findFirst({ where: { paymentId: payment.id } });
    if (raced) return raced;
    throw error;
  }
}
