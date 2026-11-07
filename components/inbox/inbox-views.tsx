"use client";

import { Bot } from "lucide-react";
import { formatNumber } from "@/components/console/page";
import { cn } from "@/lib/utils";
import { PRIORITY_OPTIONS, QUEUES, SORT_OPTIONS, type InboxQueue, type InboxSort } from "@/components/inbox/types";

/** Left rail: queues with live counts, a chatbot filter, and sort / priority filters at the bottom. Shown from xl up. */
export function InboxViews({
  queue,
  counts,
  onQueue,
  chatbots,
  chatbotId,
  onChatbot,
  sort,
  onSort,
  priority,
  onPriority,
}: {
  queue: InboxQueue;
  counts: Partial<Record<InboxQueue, number>>;
  onQueue: (queue: InboxQueue) => void;
  chatbots: Array<{ id: string; name: string }>;
  chatbotId: string;
  onChatbot: (id: string) => void;
  sort: InboxSort;
  onSort: (sort: InboxSort) => void;
  priority: string;
  onPriority: (priority: string) => void;
}) {
  const filtersActive = sort !== "recent" || Boolean(priority);
  return (
    <nav aria-label="Inbox views" className="scroll-thin flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-3">
      <div>
        <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">Views</p>
        <ul className="space-y-0.5">
          {QUEUES.map((item) => {
            const active = item.id === queue;
            const Icon = item.icon;
            const count = counts[item.id];
            return (
              <li key={item.id}>
                <button
                  type="button"
                  aria-current={active ? "true" : undefined}
                  onClick={() => onQueue(item.id)}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-sm transition-colors",
                    active ? "bg-white font-medium text-foreground shadow-sm ring-1 ring-border" : "text-muted-foreground hover:bg-white/70 hover:text-foreground"
                  )}
                >
                  <Icon className={cn("h-4 w-4 shrink-0", active ? "text-blue-600" : "opacity-80")} />
                  <span className="min-w-0 flex-1 truncate">{item.label}</span>
                  {count !== undefined ? (
                    <span
                      className={cn(
                        "min-w-6 rounded-full px-1.5 text-center text-xs tabular-nums",
                        active ? "bg-blue-600 text-white" : item.id === "human" && count > 0 ? "bg-foreground/90 text-white" : "text-muted-foreground"
                      )}
                    >
                      {formatNumber(count)}
                    </span>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {chatbots.length > 1 ? (
        <div>
          <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">Chatbots</p>
          <ul className="space-y-0.5">
            {[{ id: "", name: "All chatbots" }, ...chatbots].map((bot) => {
              const active = bot.id === chatbotId;
              return (
                <li key={bot.id || "all"}>
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChatbot(bot.id)}
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-sm transition-colors",
                      active ? "bg-white font-medium text-foreground shadow-sm ring-1 ring-border" : "text-muted-foreground hover:bg-white/70 hover:text-foreground"
                    )}
                  >
                    <Bot className={cn("h-4 w-4 shrink-0", active ? "text-blue-600" : "opacity-70")} />
                    <span className="truncate">{bot.name}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      {/* Filters, pinned to the bottom of the rail */}
      <div className="mt-auto rounded-xl border border-border bg-white p-3">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">Filters</p>
          {filtersActive ? (
            <button
              type="button"
              onClick={() => {
                onSort("recent");
                onPriority("");
              }}
              className="text-xs font-medium text-blue-700 hover:underline"
            >
              Reset
            </button>
          ) : null}
        </div>

        <label className="block">
          <span className="mb-1 block text-xs text-muted-foreground">Sort by</span>
          <select value={sort} onChange={(event) => onSort(event.target.value as InboxSort)} className="native-select h-8 text-sm">
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <fieldset className="mt-3">
          <legend className="mb-1.5 text-xs text-muted-foreground">Priority</legend>
          <div className="flex flex-wrap gap-1.5">
            {[{ value: "", label: "Any" }, ...PRIORITY_OPTIONS].map((option) => {
              const active = priority === option.value;
              return (
                <button
                  key={option.value || "any"}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onPriority(option.value)}
                  className={cn(
                    "h-7 rounded-full border px-2.5 text-xs font-medium transition-colors",
                    active ? "border-blue-600 bg-blue-600 text-white" : "border-border text-muted-foreground hover:border-slate-300 hover:text-foreground"
                  )}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </fieldset>
      </div>
    </nav>
  );
}
