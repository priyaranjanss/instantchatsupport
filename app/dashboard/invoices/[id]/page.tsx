"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import DashboardLayout from "@/components/dashboard-layout";
import { PremiumProtection } from "@/components/route-protection";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

interface Invoice {
  id: string;
  invoiceNumber: string;
  plan: string;
  periodStart: string;
  periodEnd: string;
  grossInclusivePaise: number;
  taxPaise: number;
  cgstPaise: number;
  sgstPaise: number;
  igstPaise: number;
  supplyType: string;
  gstin?: string | null;
  billingName?: string | null;
  billingAddress?: string | null;
  billingState?: string | null;
  billingCountry?: string | null;
  companyGstin?: string | null;
  companyName?: string | null;
  companyAddress?: string | null;
  issuedAt: string;
}

const rupees = (paise: number) =>
  `₹${(paise / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });

export default function InvoiceDetailPage() {
  const params = useParams();
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/invoices/${params.id}`)
      .then(async (res) => {
        if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error || "Failed to load invoice");
        return res.json();
      })
      .then((data) => active && setInvoice(data.invoice))
      .catch((err) => active && setError(err.message));
    return () => { active = false; };
  }, [params.id]);

  if (error || !invoice) {
    return (
      <PremiumProtection>
        <DashboardLayout title="Invoice" backHref="/dashboard/invoices">
          {error ? (
            <p className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
          ) : (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading invoice…
            </p>
          )}
        </DashboardLayout>
      </PremiumProtection>
    );
  }

  const taxablePaise = invoice.grossInclusivePaise - invoice.taxPaise;
  const isZeroTax = invoice.taxPaise === 0;

  return (
    <PremiumProtection>
      <DashboardLayout
        title={`Invoice ${invoice.invoiceNumber}`}
        backHref="/dashboard/invoices"
        description={`Tax invoice issued ${fmtDate(invoice.issuedAt)}`}
        actions={
          <Button variant="outline" onClick={() => window.print()} className="print:hidden">
            Print or save PDF
          </Button>
        }
      >
        <div>
          <div id="invoice-print" className="relative mx-auto w-full max-w-3xl overflow-hidden rounded-xl border border-border bg-white p-8 shadow-sm sm:p-10 print:border-0 print:p-0 print:shadow-none">
            <span aria-hidden className="absolute inset-x-0 top-0 h-1 bg-navy print:hidden" />
            <div className="flex items-start justify-between gap-6 border-b pb-6">
              <div>
                <h2 className="text-xl font-semibold">Tax invoice</h2>
                <p className="text-sm text-muted-foreground mt-1 font-mono">{invoice.invoiceNumber}</p>
              </div>
              <div className="text-right text-sm space-y-0.5">
                <p className="font-semibold">{invoice.companyName || "ICS - Instant Chat Support"}</p>
                {invoice.companyGstin && <p className="text-muted-foreground">GSTIN: {invoice.companyGstin}</p>}
                {invoice.companyAddress && (
                  <p className="text-muted-foreground whitespace-pre-line max-w-xs ml-auto">{invoice.companyAddress}</p>
                )}
              </div>
            </div>

            <div className="grid gap-6 py-6 sm:grid-cols-2 border-b">
              <div className="space-y-1 text-sm">
                <p className="text-xs font-medium text-muted-foreground">Buyer (Bill to)</p>
                <p className="font-semibold">{invoice.billingName || "—"}</p>
                {invoice.billingAddress && <p className="text-muted-foreground whitespace-pre-line">{invoice.billingAddress}</p>}
                {invoice.billingState && <p className="text-muted-foreground">{invoice.billingState}</p>}
                {invoice.billingCountry && <p className="text-muted-foreground">{invoice.billingCountry}</p>}
                {invoice.gstin && <p className="text-muted-foreground font-mono">GSTIN: {invoice.gstin}</p>}
              </div>
              <div className="space-y-1 text-sm sm:text-right">
                <p className="text-xs font-medium text-muted-foreground">Details</p>
                <p className="text-muted-foreground">Invoice date: <span className="text-foreground">{fmtDate(invoice.issuedAt)}</span></p>
                <p className="text-muted-foreground">Service period: <span className="text-foreground">{fmtDate(invoice.periodStart)} – {fmtDate(invoice.periodEnd)}</span></p>
                <p className="text-muted-foreground">Place of supply: <span className="text-foreground">{invoice.billingState || "—"}</span></p>
                <p className="text-muted-foreground">Supply type: <span className="text-foreground">{invoice.supplyType}</span></p>
              </div>
            </div>

            <table className="w-full text-sm mt-6">
              <thead>
                <tr className="text-left border-b-2 border-border">
                  <th className="py-2 font-semibold">Description</th>
                  <th className="py-2 font-semibold text-right">Qty</th>
                  <th className="py-2 font-semibold text-right">Taxable value</th>
                  <th className="py-2 font-semibold text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b">
                  <td className="py-3">
                    <p className="font-medium capitalize">{invoice.plan.toLowerCase()} plan — subscription (SAC 998314)</p>
                    <p className="text-xs text-muted-foreground">Monthly, {fmtDate(invoice.periodStart)} to {fmtDate(invoice.periodEnd)}</p>
                  </td>
                  <td className="py-3 text-right tabular-nums">1</td>
                  <td className="py-3 text-right tabular-nums">{rupees(taxablePaise)}</td>
                  <td className="py-3 text-right tabular-nums">{rupees(taxablePaise)}</td>
                </tr>
              </tbody>
            </table>

            <div className="mt-4 flex justify-end">
              <div className="w-full max-w-xs space-y-1 text-sm">
                <div className="flex justify-between text-muted-foreground">
                  <span>Taxable value</span>
                  <span className="tabular-nums">{rupees(taxablePaise)}</span>
                </div>
                {isZeroTax ? (
                  <div className="flex justify-between text-muted-foreground">
                    <span>CGST / SGST / IGST</span>
                    <span className="tabular-nums">₹0.00</span>
                  </div>
                ) : (
                  <>
                    {invoice.igstPaise > 0 ? (
                      <div className="flex justify-between text-muted-foreground">
                        <span>IGST @ 18%</span>
                        <span className="tabular-nums">{rupees(invoice.igstPaise)}</span>
                      </div>
                    ) : (
                      <>
                        <div className="flex justify-between text-muted-foreground">
                          <span>CGST @ 9%</span>
                          <span className="tabular-nums">{rupees(invoice.cgstPaise)}</span>
                        </div>
                        <div className="flex justify-between text-muted-foreground">
                          <span>SGST @ 9%</span>
                          <span className="tabular-nums">{rupees(invoice.sgstPaise)}</span>
                        </div>
                      </>
                    )}
                  </>
                )}
                <div className="flex justify-between mt-1 border-t border-border pt-2 font-semibold">
                  <span>Total paid</span>
                  <span className="tabular-nums">{rupees(invoice.grossInclusivePaise)}</span>
                </div>
              </div>
            </div>

            <p className="mt-2 text-xs text-muted-foreground text-right">
              * Prices are inclusive of GST where applicable; tax shown is extracted from the amount charged (reverse of 18%).
            </p>

            <div className="mt-8 border-t pt-4 text-xs text-muted-foreground space-y-1">
              <p>This is a computer-generated invoice.</p>
              <p>Payment received via Razorpay for the plan above. No goods returned; services rendered in full for the period shown.</p>
            </div>
          </div>
        </div>
      </DashboardLayout>
    </PremiumProtection>
  );
}
