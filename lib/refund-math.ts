/**
 * Pro-rata refund maths, kept free of the database so it can be tested.
 *
 * Every payment buys a period (periodStart → periodEnd). On cancel, the part of
 * each payment that is not used yet is returned:
 *   - a payment whose period has ended: nothing back;
 *   - the payment for the current period: the unused share, by time;
 *   - a payment for a later period (paid early): all of it.
 * Amounts round down to the paisa, so ICS never refunds more than was paid.
 * Razorpay does not refund less than ₹1, so smaller remainders are skipped.
 */

export const MIN_REFUND_PAISE = 100;

export type RefundablePayment = {
  id: string;
  amountPaise: number;
  periodStart: Date;
  periodEnd: Date;
};

export type RefundLine = {
  paymentId: string;
  amountPaise: number;
  unusedFrom: Date;
};

export function refundLines(payments: RefundablePayment[], now: Date): RefundLine[] {
  const lines: RefundLine[] = [];
  for (const payment of payments) {
    const start = payment.periodStart.getTime();
    const end = payment.periodEnd.getTime();
    const total = end - start;
    if (!(total > 0) || !(payment.amountPaise > 0)) continue;
    if (end <= now.getTime()) continue;

    const unusedFrom = Math.max(now.getTime(), start);
    const unused = end - unusedFrom;
    const amountPaise = Math.min(payment.amountPaise, Math.floor((payment.amountPaise * unused) / total));
    if (amountPaise < MIN_REFUND_PAISE) continue;
    lines.push({ paymentId: payment.id, amountPaise, unusedFrom: new Date(unusedFrom) });
  }
  return lines;
}

export function totalRefundPaise(lines: RefundLine[]): number {
  return lines.reduce((sum, line) => sum + line.amountPaise, 0);
}

export function formatRupees(paise: number): string {
  return `₹${(paise / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
