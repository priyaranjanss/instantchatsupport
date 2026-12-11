"use client";

import { useEffect, useState } from "react";
import SuperAdminLayout from "@/components/super-admin-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, LoadingRows, Panel } from "@/components/console/page";
import { formatDays, formatReplyTime, formatTime, type SupportPromise } from "@/lib/support-promise";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// Deliberately blank: the team types in the hours it can keep. No suggested hours.
const EMPTY: SupportPromise = { enabled: false, days: [], start: "", end: "", firstReplyHours: 0, outsideHours: "", extra: "" };

export default function SupportPromiseAdminPage() {
  const [form, setForm] = useState<SupportPromise>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  useEffect(() => {
    fetch("/api/super-admin/support-promise", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.promise) setForm({ ...EMPTY, ...data.promise });
      })
      .finally(() => setLoading(false));
  }, []);

  const set = <K extends keyof SupportPromise>(key: K, value: SupportPromise[K]) => setForm((f) => ({ ...f, [key]: value }));
  const toggleDay = (day: number) =>
    set("days", form.days.includes(day) ? form.days.filter((d) => d !== day) : [...form.days, day].sort());

  const save = async (enabled: boolean) => {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/super-admin/support-promise", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, enabled }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not save");
      setForm({ ...EMPTY, ...data.promise });
      setMessage({ tone: "ok", text: enabled ? "Published at /support-promise." : "Saved. The page is hidden." });
    } catch (error) {
      setMessage({ tone: "error", text: error instanceof Error ? error.message : "Could not save" });
    } finally {
      setSaving(false);
    }
  };

  const preview =
    form.days.length && form.start && form.end && form.firstReplyHours > 0
      ? `${formatDays(form.days)}, ${formatTime(form.start)} to ${formatTime(form.end)} IST. First reply within ${formatReplyTime(form.firstReplyHours)}.`
      : null;

  return (
    <SuperAdminLayout
      title="Support promise"
      description="The reply window you publish to shop owners, in IST. The page and its footer link stay hidden until you publish."
    >
      {loading ? (
        <Panel flush>
          <LoadingRows rows={4} />
        </Panel>
      ) : (
        <Panel>
          <div className="space-y-5">
            <p className="text-sm">
              Status:{" "}
              <strong>{form.enabled ? "Published" : "Hidden"}</strong>
              {form.enabled ? (
                <>
                  {" · "}
                  <a className="underline underline-offset-2" href="/support-promise" target="_blank" rel="noreferrer">
                    view page
                  </a>
                </>
              ) : null}
            </p>

            <Field label="Days you reply">
              <div className="flex flex-wrap gap-2">
                {DAYS.map((label, day) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => toggleDay(day)}
                    aria-pressed={form.days.includes(day)}
                    className={`rounded-md border px-3 py-1.5 text-sm ${form.days.includes(day) ? "border-blue-600 bg-blue-50 text-blue-700" : "border-border"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </Field>

            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="From (IST)">
                <Input type="time" value={form.start} onChange={(e) => set("start", e.target.value)} />
              </Field>
              <Field label="To (IST)">
                <Input type="time" value={form.end} onChange={(e) => set("end", e.target.value)} />
              </Field>
              <Field label="First reply within (hours)">
                <Input
                  type="number"
                  min={0.25}
                  max={72}
                  step={0.25}
                  value={form.firstReplyHours || ""}
                  onChange={(e) => set("firstReplyHours", Number(e.target.value))}
                />
              </Field>
            </div>

            <Field label="Messages sent outside these hours are answered…">
              <Input
                placeholder="for example: by noon on the next working day"
                value={form.outsideHours}
                onChange={(e) => set("outsideHours", e.target.value)}
              />
            </Field>

            <Field label="Other commitments (optional, one per line)">
              <textarea
                className="w-full rounded-md border border-border bg-white px-3 py-2 text-sm"
                rows={3}
                value={form.extra}
                onChange={(e) => set("extra", e.target.value)}
              />
            </Field>

            {preview ? <p className="rounded-md bg-muted px-3 py-2 text-sm">{preview}</p> : null}
            {message ? (
              <p className={message.tone === "ok" ? "text-sm text-emerald-700" : "text-sm text-red-700"}>{message.text}</p>
            ) : null}

            <div className="flex flex-wrap gap-2">
              <Button onClick={() => save(true)} disabled={saving}>
                {saving ? "Saving…" : form.enabled ? "Save and keep published" : "Publish"}
              </Button>
              {form.enabled ? (
                <Button variant="outline" onClick={() => save(false)} disabled={saving}>
                  Hide the page
                </Button>
              ) : null}
            </div>
          </div>
        </Panel>
      )}
    </SuperAdminLayout>
  );
}
