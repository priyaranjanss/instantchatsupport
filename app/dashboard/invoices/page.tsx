"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarDays, FileText, Landmark, Receipt } from "lucide-react";
import DashboardLayout from "@/components/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { EmptyState, LoadingRows, Panel, StatStrip, formatDate, toTitle } from "@/components/console/page";
import { PremiumProtection } from "@/components/route-protection";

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

  const list = invoices ?? [];
  const totalPaid = list.reduce((sum, inv) => sum + inv.grossInclusivePaise, 0);
  const totalTax = list.reduce((sum, inv) => sum + inv.taxPaise, 0);
  const latest = list.reduce<InvoiceRow | null>(
    (acc, inv) => (!acc || new Date(inv.issuedAt) > new Date(acc.issuedAt) ? inv : acc),
    null
  );

  return (
    <PremiumProtection>
      <DashboardLayout title="Invoices" description="GST invoices for every subscription payment.">
        {list.length > 0 ? (
          <StatStrip
            items={[
              { label: "Invoices", value: list.length.toLocaleString(), icon: FileText },
              { label: "Total paid", value: rupees(totalPaid), hint: "Including GST", icon: Receipt },
              { label: "GST paid", value: rupees(totalTax), icon: Landmark },
              {
                label: "Latest invoice",
                value: latest ? formatDate(latest.issuedAt) : "—",
                hint: latest ? toTitle(latest.plan) + " plan" : undefined,
                icon: CalendarDays,
              },
            ]}
          />
        ) : null}

        <Panel flush>
          {invoices === null && !error ? (
            <LoadingRows rows={3} />
          ) : error ? (
            <p className="px-5 py-6 text-sm text-destructive">{error}</p>
          ) : invoices && invoices.length === 0 ? (
            <EmptyState
              title="No invoices yet"
              description="An invoice is issued automatically each time a paid plan is charged."
              action={
                <Button asChild variant="outline">
                  <Link href="/dashboard/settings">View plans</Link>
                </Button>
              }
            />
          ) : (
            <Table className="min-w-[760px]">
              <THead>
                <tr>
                  <TH>Invoice</TH>
                  <TH>Issued</TH>
                  <TH>Plan</TH>
                  <TH>Period</TH>
                  <TH className="text-right">Amount</TH>
                  <TH className="text-right">GST</TH>
                  <TH>Supply</TH>
                  <TH className="text-right">
                    <span className="sr-only">Actions</span>
                  </TH>
                </tr>
              </THead>
              <TBody>
                {invoices!.map((inv) => (
                  <TR key={inv.id}>
                    <TD>
                      <Link href={`/dashboard/invoices/${inv.id}`} className="group flex items-center gap-2.5">
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
                          <FileText className="h-4 w-4" />
                        </span>
                        <span className="font-mono text-xs group-hover:text-blue-700">{inv.invoiceNumber}</span>
                      </Link>
                    </TD>
                    <TD className="whitespace-nowrap">{formatDate(inv.issuedAt)}</TD>
                    <TD>
                      <span className="rounded-full border border-border px-2 py-0.5 text-xs font-medium">{toTitle(inv.plan)}</span>
                    </TD>
                    <TD className="whitespace-nowrap text-muted-foreground">
                      {formatDate(inv.periodStart)} – {formatDate(inv.periodEnd)}
                    </TD>
                    <TD className="text-right font-medium tabular-nums">{rupees(inv.grossInclusivePaise)}</TD>
                    <TD className="text-right tabular-nums text-muted-foreground">
                      {inv.taxPaise > 0 ? rupees(inv.taxPaise) : "—"}
                    </TD>
                    <TD className="whitespace-nowrap text-muted-foreground">
                      {supplyLabel[inv.supplyType] || inv.supplyType}
                    </TD>
                    <TD className="text-right">
                      <Button asChild variant="outline" size="sm">
                        <Link href={`/dashboard/invoices/${inv.id}`}>View</Link>
                      </Button>
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </Panel>
      </DashboardLayout>
    </PremiumProtection>
  );
}
