"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import DashboardLayout from "@/components/dashboard-layout";
import { PremiumProtection } from "@/components/route-protection";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState, Field, LoadingRows, Panel, StatusBadge, formatDate } from "@/components/console/page";

type ActionRow = { action: string; title: string; description: string; mode: "off" | "ask" };
type RequestRow = {
  id: string;
  action: string;
  orderNumber: string;
  status: string;
  summary: string;
  requestedBy: string;
  error: string | null;
  createdAt: string;
  executedAt: string | null;
  preview: { before?: unknown; after?: unknown } | null;
};

const STATUS_LABEL: Record<string, string> = {
  PROPOSED: "Waiting for you",
  EXECUTING: "Running",
  EXECUTED: "Done",
  FAILED: "Failed",
  REJECTED: "Rejected",
  UNDOING: "Undoing",
  UNDONE: "Undone",
};

const EMPTY_ADDRESS = { first_name: "", last_name: "", address_1: "", address_2: "", city: "", state: "", postcode: "", country: "IN", phone: "" };

export default function StoreActionsPage() {
  const { chatbotId } = useParams<{ chatbotId: string }>();
  const [data, setData] = useState<{ pilot: boolean; storeConnected?: boolean; actions?: ActionRow[]; requests?: RequestRow[] } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ action: "update_shipping_address", orderNumber: "", address: EMPTY_ADDRESS });
  const [preview, setPreview] = useState<{ summary: string; before: unknown; after: unknown } | null>(null);

  const load = useCallback(async () => {
    const res = await fetch(`/api/chatbots/${encodeURIComponent(chatbotId)}/actions`, { cache: "no-store" });
    setData(res.ok ? await res.json() : { pilot: false });
  }, [chatbotId]);

  useEffect(() => {
    void load();
    const timer = setInterval(load, 30_000);
    return () => clearInterval(timer);
  }, [load]);

  const call = async (key: string, url: string, init: RequestInit) => {
    setBusy(key);
    setError(null);
    try {
      const res = await fetch(url, { headers: { "Content-Type": "application/json" }, ...init });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || "Something went wrong");
      return body;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
      return null;
    } finally {
      setBusy(null);
      void load();
    }
  };

  const base = `/api/chatbots/${encodeURIComponent(chatbotId)}/actions`;
  const setMode = (action: string, mode: "off" | "ask") => call(`mode-${action}`, base, { method: "PATCH", body: JSON.stringify({ action, mode }) });
  const decide = (id: string, decision: "approve" | "reject" | "undo") =>
    call(`${decision}-${id}`, `${base}/${encodeURIComponent(id)}`, { method: "POST", body: JSON.stringify({ decision }) });

  const proposalBody = (dryRun: boolean) =>
    JSON.stringify({
      action: form.action,
      orderNumber: form.orderNumber,
      params: form.action === "update_shipping_address" ? { address: form.address } : {},
      dryRun,
    });
  const runDryRun = async () => {
    setPreview(null);
    const result = await call("dry", base, { method: "POST", body: proposalBody(true) });
    if (result) setPreview(result);
  };
  const sendForApproval = async () => {
    const result = await call("propose", base, { method: "POST", body: proposalBody(false) });
    if (result) {
      setPreview(null);
      setForm((f) => ({ ...f, orderNumber: "", address: EMPTY_ADDRESS }));
    }
  };

  const pending = (data?.requests ?? []).filter((r) => r.status === "PROPOSED");
  const log = (data?.requests ?? []).filter((r) => r.status !== "PROPOSED");

  return (
    <PremiumProtection>
      <DashboardLayout
        title="Store actions (pilot)"
        description="Let the chat make three small, reversible changes to WooCommerce orders. Nothing runs until you approve it."
      >
        {!data ? (
          <Panel flush>
            <LoadingRows rows={4} />
          </Panel>
        ) : !data.pilot ? (
          <Panel>
            <EmptyState
              title="Not in the pilot"
              description="Store actions are being tried with a few shops first. Write to support if you would like to join."
            />
          </Panel>
        ) : (
          <div className="space-y-6">
            {error ? <p className="text-sm text-red-700">{error}</p> : null}
            {!data.storeConnected ? (
              <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
                Connect your WooCommerce store on the Install &amp; integrations page first.
              </p>
            ) : null}

            <Panel
              title="Before you switch anything on"
              description="Use a separate WordPress user for ICS with the 'ICS order assistant' role (the plugin adds it). That role can only read and edit orders: no products, customers, settings or payments. Create an Application Password for that user and use it in the store connection."
            >
              <ul className="space-y-3">
                {(data.actions ?? []).map((row) => (
                  <li key={row.action} className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-3 last:border-0 last:pb-0">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{row.title}</p>
                      <p className="text-xs text-muted-foreground">{row.description}</p>
                    </div>
                    <div className="flex gap-1" role="radiogroup" aria-label={row.title}>
                      {(["off", "ask"] as const).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          role="radio"
                          aria-checked={row.mode === mode}
                          disabled={busy === `mode-${row.action}`}
                          onClick={() => setMode(row.action, mode)}
                          className={`rounded-md border px-3 py-1.5 text-xs ${row.mode === mode ? "border-blue-600 bg-blue-50 text-blue-700" : "border-border"}`}
                        >
                          {mode === "off" ? "Off" : "Ask me first"}
                        </button>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            </Panel>

            <Panel title={`Waiting for you (${pending.length})`} description="Each one is checked against the order again when you approve it.">
              {pending.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nothing waiting.</p>
              ) : (
                <ul className="space-y-3">
                  {pending.map((r) => (
                    <li key={r.id} className="rounded-lg border border-border p-3">
                      <p className="text-sm font-medium">{r.summary}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Asked by {r.requestedBy === "visitor" ? "the customer in chat" : "your team"} · {formatDate(r.createdAt)}
                      </p>
                      <PreviewDiff value={r.preview} />
                      <div className="mt-2 flex gap-2">
                        <Button size="sm" onClick={() => decide(r.id, "approve")} disabled={busy !== null}>
                          {busy === `approve-${r.id}` ? "Running…" : "Approve and run"}
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => decide(r.id, "reject")} disabled={busy !== null}>
                          Reject
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>

            <Panel title="Make a change for a customer" description="Preview it first (dry run): nothing is sent to the store until you approve it above.">
              <div className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Action">
                    <select
                      className="h-9 w-full rounded-md border border-border bg-white px-2 text-sm"
                      value={form.action}
                      onChange={(e) => {
                        setPreview(null);
                        setForm({ ...form, action: e.target.value });
                      }}
                    >
                      {(data.actions ?? []).filter((a) => a.mode === "ask").map((a) => (
                        <option key={a.action} value={a.action}>
                          {a.title}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Order number">
                    <Input value={form.orderNumber} onChange={(e) => setForm({ ...form, orderNumber: e.target.value })} placeholder="1042" />
                  </Field>
                </div>
                {form.action === "update_shipping_address" ? (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {(
                      [
                        ["first_name", "First name"],
                        ["last_name", "Last name"],
                        ["address_1", "Address line 1"],
                        ["address_2", "Address line 2"],
                        ["city", "City"],
                        ["state", "State code (e.g. MH)"],
                        ["postcode", "PIN code"],
                        ["phone", "Phone"],
                      ] as const
                    ).map(([key, label]) => (
                      <Field key={key} label={label}>
                        <Input
                          value={form.address[key]}
                          onChange={(e) => setForm({ ...form, address: { ...form.address, [key]: e.target.value } })}
                        />
                      </Field>
                    ))}
                  </div>
                ) : null}
                {preview ? (
                  <div className="rounded-md bg-muted p-3 text-sm">
                    <p className="font-medium">{preview.summary}</p>
                    <PreviewDiff value={preview} />
                  </div>
                ) : null}
                <div className="flex gap-2">
                  <Button variant="outline" onClick={runDryRun} disabled={busy !== null || !form.orderNumber.trim()}>
                    {busy === "dry" ? "Checking…" : "Preview (dry run)"}
                  </Button>
                  <Button onClick={sendForApproval} disabled={busy !== null || !preview}>
                    Add to approvals
                  </Button>
                </div>
              </div>
            </Panel>

            <Panel title="Action log" flush>
              {log.length === 0 ? (
                <p className="p-4 text-sm text-muted-foreground">No actions yet.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {log.map((r) => (
                    <li key={r.id} className="flex flex-wrap items-start justify-between gap-2 p-4">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm">{r.summary}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatDate(r.executedAt || r.createdAt)} · {r.requestedBy === "visitor" ? "customer request" : "team"}
                        </p>
                        {r.error ? <p className="mt-1 text-xs text-red-700">{r.error}</p> : null}
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={r.status} label={STATUS_LABEL[r.status] || r.status} />
                        {r.status === "EXECUTED" ? (
                          <Button size="sm" variant="outline" onClick={() => decide(r.id, "undo")} disabled={busy !== null}>
                            {busy === `undo-${r.id}` ? "Undoing…" : "Undo"}
                          </Button>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>
        )}
      </DashboardLayout>
    </PremiumProtection>
  );
}

function PreviewDiff({ value }: { value: { before?: unknown; after?: unknown } | null }) {
  if (!value) return null;
  return (
    <div className="mt-2 grid gap-2 text-xs sm:grid-cols-2">
      <div>
        <p className="font-medium text-muted-foreground">Now</p>
        <pre className="mt-1 whitespace-pre-wrap break-words rounded bg-white p-2">{JSON.stringify(value.before ?? {}, null, 2)}</pre>
      </div>
      <div>
        <p className="font-medium text-muted-foreground">After</p>
        <pre className="mt-1 whitespace-pre-wrap break-words rounded bg-white p-2">{JSON.stringify(value.after ?? {}, null, 2)}</pre>
      </div>
    </div>
  );
}
