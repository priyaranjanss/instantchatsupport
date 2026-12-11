"use client";

import { useCallback, useEffect, useState } from "react";
import SuperAdminLayout from "@/components/super-admin-layout";
import { Button } from "@/components/ui/button";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { EmptyState, LoadingRows, Panel, StatusBadge, formatDate } from "@/components/console/page";
import { formatRupees } from "@/lib/refund-math";

type RefundRow = {
  id: string;
  email: string | null;
  amountPaise: number;
  status: string;
  error: string | null;
  creditNoteNumber: string | null;
  razorpayRefundId: string | null;
  createdAt: string;
};

export default function SuperAdminRefundsPage() {
  const [rows, setRows] = useState<RefundRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [retrying, setRetrying] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/super-admin/refunds", { cache: "no-store" });
      if (res.ok) setRows((await res.json()).refunds || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const failed = rows.filter((row) => row.status !== "PROCESSED").length;

  const retry = async () => {
    setRetrying(true);
    setNote(null);
    try {
      const res = await fetch("/api/super-admin/refunds", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      setNote(res.ok ? `Retried ${data.retried ?? 0}, sent ${data.processed ?? 0}.` : data.error || "Retry failed");
      await load();
    } finally {
      setRetrying(false);
    }
  };

  return (
    <SuperAdminLayout
      title="Refunds"
      description="Pro-rata refunds made when customers cancel. Each payment is refunded at most once."
      actions={
        <Button onClick={retry} disabled={retrying || failed === 0}>
          {retrying ? "Retrying…" : `Retry failed (${failed})`}
        </Button>
      }
    >
      {note ? <p className="text-sm text-muted-foreground">{note}</p> : null}
      <Panel flush>
        {loading ? (
          <LoadingRows rows={4} />
        ) : rows.length === 0 ? (
          <EmptyState title="No refunds yet" description="Refunds appear here when a customer cancels with unused days." />
        ) : (
          <Table>
            <THead>
              <TR>
                <TH>Customer</TH>
                <TH>Amount</TH>
                <TH>Status</TH>
                <TH>Credit note</TH>
                <TH>Date</TH>
              </TR>
            </THead>
            <TBody>
              {rows.map((row) => (
                <TR key={row.id}>
                  <TD>{row.email || "Deleted account"}</TD>
                  <TD className="tabular-nums">{formatRupees(row.amountPaise)}</TD>
                  <TD>
                    <StatusBadge
                      status={row.status === "PROCESSED" ? "ACTIVE" : "INACTIVE"}
                      label={row.status === "PROCESSED" ? "Sent" : row.status === "PENDING" ? "In progress" : "Failed"}
                    />
                    {row.error ? <p className="mt-1 max-w-xs truncate text-xs text-red-700" title={row.error}>{row.error}</p> : null}
                  </TD>
                  <TD>{row.creditNoteNumber || "—"}</TD>
                  <TD>{formatDate(row.createdAt)}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </Panel>
    </SuperAdminLayout>
  );
}
