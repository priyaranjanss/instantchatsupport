"use client";

import { useId, useMemo, useState } from "react";
import Link from "next/link";

export type CalculatorPlan = { name: string; price: number; conversations: number | null };

const inr = (value: number) => `₹${Math.round(value).toLocaleString("en-IN")}`;

/**
 * Estimates what answering website chats costs by hand vs. with an AI-first plan.
 * Every input is the visitor's own; nothing here is a measured result.
 */
export default function CostCalculator({ plans }: { plans: CalculatorPlan[] }) {
  const id = useId();
  const [chats, setChats] = useState(400);
  const [minutes, setMinutes] = useState(6);
  const [hourly, setHourly] = useState(200);
  const [aiShare, setAiShare] = useState(50);

  const result = useMemo(() => {
    const manualHours = (chats * minutes) / 60;
    const manualCost = manualHours * hourly;
    const humanChats = chats * (1 - aiShare / 100);
    const remainingCost = ((humanChats * minutes) / 60) * hourly;
    const fitting = plans
      .filter((plan) => plan.conversations === null || plan.conversations === -1 || plan.conversations >= chats)
      .sort((a, b) => a.price - b.price)[0];
    const planPrice = fitting?.price ?? null;
    const total = planPrice === null ? null : remainingCost + planPrice;
    return { manualHours, manualCost, remainingCost, fitting, total, saved: total === null ? null : manualCost - total };
  }, [chats, minutes, hourly, aiShare, plans]);

  const field = "mt-1.5 w-full rounded-md border border-border bg-white px-3 py-2 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500";

  return (
    <div className="grid gap-8 rounded-lg border border-border bg-white p-6 lg:grid-cols-2 lg:p-8">
      <form className="grid gap-5 sm:grid-cols-2" onSubmit={(event) => event.preventDefault()}>
        <label className="text-sm font-medium" htmlFor={`${id}-chats`}>
          Website chats per month
          <input id={`${id}-chats`} type="number" min={0} max={100000} value={chats} onChange={(e) => setChats(Math.max(0, Number(e.target.value) || 0))} className={field} />
        </label>
        <label className="text-sm font-medium" htmlFor={`${id}-minutes`}>
          Minutes per chat, by hand
          <input id={`${id}-minutes`} type="number" min={1} max={120} value={minutes} onChange={(e) => setMinutes(Math.max(1, Number(e.target.value) || 1))} className={field} />
        </label>
        <label className="text-sm font-medium" htmlFor={`${id}-hourly`}>
          Staff cost per hour (₹)
          <input id={`${id}-hourly`} type="number" min={0} max={10000} value={hourly} onChange={(e) => setHourly(Math.max(0, Number(e.target.value) || 0))} className={field} />
        </label>
        <label className="text-sm font-medium" htmlFor={`${id}-ai`}>
          Chats the AI resolves: {aiShare}%
          <input id={`${id}-ai`} type="range" min={0} max={90} step={5} value={aiShare} onChange={(e) => setAiShare(Number(e.target.value))} className="mt-3 w-full accent-blue-600" />
        </label>
        <p className="text-xs leading-5 text-muted-foreground sm:col-span-2">
          The share the AI resolves depends on how repetitive your questions are and how complete your content is. Start low,
          then measure your own resolution rate in analytics after a few weeks.
        </p>
      </form>

      <div aria-live="polite" className="rounded-lg bg-slate-50 p-6">
        <dl className="space-y-4 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Answering every chat by hand</dt>
            <dd className="font-semibold tabular-nums">{inr(result.manualCost)}/month · {Math.round(result.manualHours)} h</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Staff time for chats the AI can&apos;t resolve</dt>
            <dd className="font-semibold tabular-nums">{inr(result.remainingCost)}/month</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Smallest plan that fits {chats.toLocaleString("en-IN")} chats</dt>
            <dd className="font-semibold tabular-nums">
              {result.fitting ? `${result.fitting.name} · ${result.fitting.price === 0 ? "Free" : `${inr(result.fitting.price)}/month`}` : "Contact us"}
            </dd>
          </div>
          <div className="flex justify-between gap-4 border-t border-border pt-4 text-base">
            <dt className="font-semibold">Estimated monthly cost with AI</dt>
            <dd className="font-semibold tabular-nums text-blue-700">{result.total === null ? "—" : inr(result.total)}</dd>
          </div>
          {result.saved !== null ? (
            <div className="flex justify-between gap-4 text-base">
              <dt className="font-semibold">Estimated difference</dt>
              <dd className={`font-semibold tabular-nums ${result.saved >= 0 ? "text-emerald-700" : "text-rose-700"}`}>
                {result.saved >= 0 ? `${inr(result.saved)} less per month` : `${inr(-result.saved)} more per month`}
              </dd>
            </div>
          ) : null}
        </dl>
        <p className="mt-5 text-xs leading-5 text-muted-foreground">
          An estimate from your inputs, not a quote. Plan prices include GST. Compare every limit on the{" "}
          <Link href="/pricing" className="text-blue-600 hover:underline">pricing page</Link>.
        </p>
      </div>
    </div>
  );
}
