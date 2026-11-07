"use client";

import { ChevronDown } from "lucide-react";
import { statusTone } from "@/components/console/tones";
import { formatNumber } from "@/components/console/page";
import { LEAD_STATUSES } from "@/components/leads/lead-kanban-board";
import { cn } from "@/lib/utils";

/*
 * Lead stages are the one place the console uses a full colour scheme.
 * Each stage keeps one colour everywhere (rail, table pill, board column, detail drawer),
 * and always appears with its name, so colour is never the only cue.
 */

export const stageTone = (stage?: string | null) => statusTone(stage);

/** Stage picker styled as a coloured pill. */
export function StageSelect({
  value,
  onChange,
  label,
  id,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  id?: string;
  className?: string;
}) {
  const tone = stageTone(value);
  return (
    <span className={cn("relative inline-flex", className)}>
      <span aria-hidden className={cn("pointer-events-none absolute left-2.5 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full", tone.dot)} />
      <select
        id={id}
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={cn(
          "h-7 w-full cursor-pointer appearance-none rounded-full border pl-6 pr-7 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
          tone.badge
        )}
      >
        {LEAD_STATUSES.map((status) => (
          <option key={status.id} value={status.id}>
            {status.label}
          </option>
        ))}
      </select>
      <ChevronDown aria-hidden className={cn("pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 opacity-70", tone.text)} />
    </span>
  );
}

/** Pipeline rail: one tile per stage with count and value; click to filter, click again to clear. */
export function StageRail({
  counts,
  values,
  selected,
  onSelect,
  formatValue,
}: {
  counts: Record<string, number>;
  values?: Record<string, number>;
  selected: string;
  onSelect: (stage: string) => void;
  formatValue: (value: number) => string;
}) {
  const total = LEAD_STATUSES.reduce((sum, stage) => sum + (counts[stage.id] || 0), 0);
  return (
    <div role="radiogroup" aria-label="Filter by stage" className="console-panel grid grid-cols-2 overflow-hidden sm:grid-cols-3 xl:grid-cols-6">
      {LEAD_STATUSES.map((stage, index) => {
        const tone = stageTone(stage.id);
        const count = counts[stage.id] || 0;
        const active = selected === stage.id;
        const share = total ? Math.round((count / total) * 100) : 0;
        return (
          <button
            key={stage.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onSelect(active ? "ALL" : stage.id)}
            className={cn(
              "relative min-w-0 border-border px-4 pb-3 pt-3.5 text-left transition-colors",
              index > 0 && "border-l",
              index >= 2 && "max-sm:border-t",
              index % 2 === 0 && "max-sm:border-l-0",
              index >= 3 && "sm:max-xl:border-t",
              index % 3 === 0 && "sm:max-xl:border-l-0",
              active ? tone.wash : "hover:bg-muted/40"
            )}
          >
            <span aria-hidden className={cn("absolute inset-x-0 top-0 h-[3px]", tone.bar, !active && "opacity-80")} />
            <span className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <span aria-hidden className={cn("h-2 w-2 rounded-full", tone.dot)} />
              <span className={cn(active && tone.text)}>{stage.label}</span>
              <span className="ml-auto tabular-nums">{share}%</span>
            </span>
            <span className="mt-1.5 block text-xl font-semibold tabular-nums leading-7">{formatNumber(count)}</span>
            <span className="block truncate text-xs tabular-nums text-muted-foreground">
              {values ? formatValue(values[stage.id] || 0) : " "}
            </span>
          </button>
        );
      })}
    </div>
  );
}
