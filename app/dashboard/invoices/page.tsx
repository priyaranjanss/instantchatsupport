"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import DashboardLayout from "@/components/dashboard-layout";
import { PremiumProtection } from "@/components/route-protection";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FileText, Loader2, ReceiptText } from "lucide-react";

interface InvoiceRow {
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
  issuedAt: string;
}

const rupees = (paise: number) => `₹${(paise / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const supplyLabel: Record<string, string> = {
  INTRA: "Intra-state (CGST+SGST)",
  INTER: "Inter-state (IGST)",
  EXPORT: "Export (zero-rated)",
  UNREGISTERED: "Unregistered (B2C)",
};

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<InvoiceRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/invoices")
      .then(async (res) => {
        if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error || "Failed to load invoices");
        return res.json();
      })
      .then((data) => active && setInvoices(data.invoices || []))
      .catch((err) => active && setError(err.message));
    return () => { active = false; };
  }, []);

  return (
    <PremiumProtection>
      <DashboardLayout>
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-[#436CF4]/10 flex items-center justify-center">
              <ReceiptText className="h-5 w-5 text-[#436CF4]" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">Invoices</h1>
              <p className="text-sm text-muted-foreground">
                GST invoices for your subscription payments.
              </p>
            </div>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Payment history</CardTitle>
            </CardHeader>
            <CardContent>
              {invoices === null && !error && (
                <div className="flex items-center justify-center py-10 text-muted-foreground">
                  <Loader2 className="h-5 w-5 animate-spin mr-2" />
                  Loading invoices...
                </div>
              )}
              {error && (
                <div className="py-6 text-sm text-red-600">{error}</div>
              )}
              {invoices && invoices.length === 0 && (
                <div className="py-10 text-center space-y-3">
                  <FileText className="h-8 w-8 mx-auto text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">
                    No invoices yet. Invoices are generated when a paid plan is charged.
                  </p>
                  <Button asChild size="sm" variant="outline">
                    <Link href="/plans">View plans</Link>
                  </Button>
                </div>
              )}
              {invoices && invoices.length > 0 && (
                <div className="overflow-x-auto -mx-6">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left border-b text-muted-foreground">
                        <th className="px-6 py-3 font-medium">Invoice #</th>
                        <th className="px-4 py-3 font-medium">Date</th>
                        <th className="px-4 py-3 font-medium">Plan</th>
                        <th className="px-4 py-3 font-medium">Period</th>
                        <th className="px-4 py-3 font-medium text-right">Amount</th>
                        <th className="px-4 py-3 font-medium text-right">GST</th>
                        <th className="px-4 py-3 font-medium">Supply</th>
                        <th className="px-4 py-3 font-medium"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {invoices.map((inv) => (
                        <tr key={inv.id} className="border-b last:border-0 hover:bg-muted/40">
                          <td className="px-6 py-3 font-mono text-xs">{inv.invoiceNumber}</td>
                          <td className="px-4 py-3">
                            {new Date(inv.issuedAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                          </td>
                          <td className="px-4 py-3">
                            <Badge variant="secondary" className="capitalize">{inv.plan.toLowerCase()}</Badge>
                          </td>
                          <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                            {new Date(inv.periodStart).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}
                            {" → "}
                            {new Date(inv.periodEnd).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold tabular-nums">{rupees(inv.grossInclusivePaise)}</td>
                          <td className="px-4 py-3 text-right tabular-nums text-muted-foreground">
                            {inv.taxPaise > 0 ? rupees(inv.taxPaise) : "—"}
                          </td>
                          <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                            {supplyLabel[inv.supplyType] || inv.supplyType}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <Button asChild size="sm" variant="outline">
                              <Link href={`/dashboard/invoices/${inv.id}`}>View</Link>
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    </PremiumProtection>
  );
}
