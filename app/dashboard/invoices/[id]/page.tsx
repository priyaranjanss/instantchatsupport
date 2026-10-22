"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import DashboardLayout from "@/components/dashboard-layout";
import { PremiumProtection } from "@/components/route-protection";
import { Button } from "@/components/ui/button";
import { Loader2, ArrowLeft, Printer } from "lucide-react";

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

  if (error) {
    return (
      <PremiumProtection>
        <DashboardLayout>
          <div className="space-y-4">
            <Button asChild variant="outline" size="sm">
              <Link href="/dashboard/invoices"><ArrowLeft className="h-4 w-4 mr-2" /> Back to invoices</Link>
            </Button>
            <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-700">{error}</div>
          </div>
        </DashboardLayout>
      </PremiumProtection>
    );
  }

  if (!invoice) {
    return (
      <PremiumProtection>
        <DashboardLayout>
          <div className="flex items-center justify-center py-20 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading invoice...
          </div>
        </DashboardLayout>
      </PremiumProtection>
    );
  }

  const taxablePaise = invoice.grossInclusivePaise - invoice.taxPaise;
  const isZeroTax = invoice.taxPaise === 0;

  return (
    <PremiumProtection>
      <DashboardLayout>
        <div className="space-y-6">
          <div className="flex items-center justify-between print:hidden">
            <Button asChild variant="outline" size="sm">
              <Link href="/dashboard/invoices"><ArrowLeft className="h-4 w-4 mr-2" /> Back to invoices</Link>
            </Button>
            <Button size="sm" onClick={() => window.print()}>
              <Printer className="h-4 w-4 mr-2" /> Print
            </Button>
          </div>

          <div id="invoice-print" className="mx-auto max-w-3xl rounded-lg border bg-white p-8 sm:p-10 text-slate-900 shadow-sm print:border-0 print:shadow-none print:p-0">
            <div className="flex items-start justify-between gap-6 border-b pb-6">
              <div>
                <h1 className="text-xl font-bold uppercase tracking-wide">Tax Invoice</h1>
                <p className="text-sm text-slate-500 mt-1 font-mono">{invoice.invoiceNumber}</p>
              </div>
              <div className="text-right text-sm space-y-0.5">
                <p className="font-semibold">{invoice.companyName || "ICS - Instant Chat Support"}</p>
                {invoice.companyGstin && <p className="text-slate-600">GSTIN: {invoice.companyGstin}</p>}
                {invoice.companyAddress && (
                  <p className="text-slate-600 whitespace-pre-line max-w-xs ml-auto">{invoice.companyAddress}</p>
                )}
              </div>
            </div>

            <div className="grid gap-6 py-6 sm:grid-cols-2 border-b">
              <div className="space-y-1 text-sm">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Buyer (Bill to)</p>
                <p className="font-semibold">{invoice.billingName || "—"}</p>
                {invoice.billingAddress && <p className="text-slate-600 whitespace-pre-line">{invoice.billingAddress}</p>}
                {invoice.billingState && <p className="text-slate-600">{invoice.billingState}</p>}
                {invoice.billingCountry && <p className="text-slate-600">{invoice.billingCountry}</p>}
                {invoice.gstin && <p className="text-slate-600 font-mono">GSTIN: {invoice.gstin}</p>}
              </div>
              <div className="space-y-1 text-sm sm:text-right">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Details</p>
                <p className="text-slate-600">Invoice date: <span className="text-slate-900">{fmtDate(invoice.issuedAt)}</span></p>
                <p className="text-slate-600">Service period: <span className="text-slate-900">{fmtDate(invoice.periodStart)} – {fmtDate(invoice.periodEnd)}</span></p>
                <p className="text-slate-600">Place of supply: <span className="text-slate-900">{invoice.billingState || "—"}</span></p>
                <p className="text-slate-600">Supply type: <span className="text-slate-900">{invoice.supplyType}</span></p>
              </div>
            </div>

            <table className="w-full text-sm mt-6">
              <thead>
                <tr className="text-left border-b-2 border-slate-200">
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
                    <p className="text-xs text-slate-500">Monthly, {fmtDate(invoice.periodStart)} to {fmtDate(invoice.periodEnd)}</p>
                  </td>
                  <td className="py-3 text-right tabular-nums">1</td>
                  <td className="py-3 text-right tabular-nums">{rupees(taxablePaise)}</td>
                  <td className="py-3 text-right tabular-nums">{rupees(taxablePaise)}</td>
                </tr>
              </tbody>
            </table>

            <div className="mt-4 flex justify-end">
              <div className="w-full max-w-xs space-y-1 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Taxable value</span>
                  <span className="tabular-nums">{rupees(taxablePaise)}</span>
                </div>
                {isZeroTax ? (
                  <div className="flex justify-between text-slate-600">
                    <span>CGST / SGST / IGST</span>
                    <span className="tabular-nums">₹0.00</span>
                  </div>
                ) : (
                  <>
                    {invoice.igstPaise > 0 ? (
                      <div className="flex justify-between text-slate-600">
                        <span>IGST @ 18%</span>
                        <span className="tabular-nums">{rupees(invoice.igstPaise)}</span>
                      </div>
                    ) : (
                      <>
                        <div className="flex justify-between text-slate-600">
                          <span>CGST @ 9%</span>
                          <span className="tabular-nums">{rupees(invoice.cgstPaise)}</span>
                        </div>
                        <div className="flex justify-between text-slate-600">
                          <span>SGST @ 9%</span>
                          <span className="tabular-nums">{rupees(invoice.sgstPaise)}</span>
                        </div>
                      </>
                    )}
                  </>
                )}
                <div className="flex justify-between font-bold border-t pt-2 mt-1">
                  <span>Total paid</span>
                  <span className="tabular-nums">{rupees(invoice.grossInclusivePaise)}</span>
                </div>
              </div>
            </div>

            <p className="mt-2 text-xs text-slate-500 text-right">
              * Prices are inclusive of GST where applicable; tax shown is extracted from the amount charged (reverse of 18%).
            </p>

            <div className="mt-8 border-t pt-4 text-xs text-slate-500 space-y-1">
              <p>This is a computer-generated invoice.</p>
              <p>Payment received via Razorpay for the plan above. No goods returned; services rendered in full for the period shown.</p>
            </div>
          </div>
        </div>
      </DashboardLayout>
    </PremiumProtection>
  );
}
