"use client";

import { markdownToPreview } from "@/lib/markdown-preview";
import { forwardRef, useEffect, useRef } from "react";
import { Bot, Hand, Loader2, Paperclip, RefreshCw, Search, SlidersHorizontal, X } from "lucide-react";
import { Avatar, formatNumber, formatRelative, toTitle, useRelativeClock } from "@/components/console/page";
import { statusTone } from "@/components/console/tones";
import { PriorityLabel } from "@/components/console/ticket-table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { conversationNeedsPerson } from "@/lib/needs-person";
import {
  PRIORITY_OPTIONS,
  QUEUES,
  SORT_OPTIONS,
  isOnline,
  isUnread,
  visitorName,
  type InboxConversation,
  type InboxFilters,
  type InboxQueue,
} from "@/components/inbox/types";

const senderPrefix: Record<string, string> = { AGENT: "You: ", BOT: "AI: ", USER: "" };

export const InboxList = forwardRef<
  HTMLInputElement,
  {
    filters: InboxFilters;
    searchInput: string;
    onSearchInput: (value: string) => void;
    onFilters: (patch: Partial<InboxFilters>) => void;
    counts: Partial<Record<InboxQueue, number>>;
    chatbots: Array<{ id: string; name: string }>;
    items: InboxConversation[];
    selectedId: string | null;
    onSelect: (conversation: InboxConversation) => void;
    loading: boolean;
    loadingMore: boolean;
    hasMore: boolean;
    onLoadMore: () => void;
    onRefresh: () => void;
  }
>(function InboxList(
  {
    filters,
    searchInput,
    onSearchInput,
    onFilters,
    counts,
    chatbots,
    items,
    selectedId,
    onSelect,
    loading,
    loadingMore,
    hasMore,
    onLoadMore,
    onRefresh,
  },
  searchRef
) {
  const sentinel = useRef<HTMLLIElement>(null);
  const now = useRelativeClock();

  // Load the next page when the end of the list scrolls into view.
  useEffect(() => {
    const node = sentinel.current;
    if (!node || !hasMore) return;
    const observer = new IntersectionObserver((entries) => entries[0]?.isIntersecting && onLoadMore(), {
      rootMargin: "200px",
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, onLoadMore, items.length]);

  const queueLabel = QUEUES.find((item) => item.id === filters.queue)?.label ?? "Conversations";
  const chatbotName = chatbots.find((bot) => bot.id === filters.chatbotId)?.name;
  const activeChips = [
    filters.chatbotId ? { key: "chatbotId", label: chatbotName || "Chatbot", clear: { chatbotId: "" } } : null,
    filters.priority ? { key: "priority", label: `${toTitle(filters.priority)} priority`, clear: { priority: "" } } : null,
    filters.q ? { key: "q", label: `“${filters.q}”`, clear: { q: "" } } : null,
  ].filter(Boolean) as Array<{ key: string; label: string; clear: Partial<InboxFilters> }>;
  const filterCount = (filters.priority ? 1 : 0) + (filters.sort !== "recent" ? 1 : 0) + (filters.chatbotId ? 1 : 0);

  return (
    <div className="flex min-h-0 flex-col">
      {/* Header */}
      <div className="flex min-h-16 flex-col justify-center gap-2.5 border-b border-border px-3 py-3.5">
        {/* Queue picker for screens without the views rail */}
        <select
          aria-label="View"
          value={filters.queue}
          onChange={(event) => onFilters({ queue: event.target.value as InboxQueue })}
          className="native-select h-9 xl:hidden"
        >
          {QUEUES.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
              {counts[item.id] !== undefined ? ` (${counts[item.id]})` : ""}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-2">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">Search visitors</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              ref={searchRef}
              value={searchInput}
              onChange={(event) => onSearchInput(event.target.value)}
              placeholder="Search name or email"
              className="h-9 w-full rounded-lg border border-input bg-white pl-9 pr-8 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-blue-500 focus-visible:ring-1 focus-visible:ring-blue-500"
            />
            <kbd className="pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 rounded border border-border px-1 font-mono text-[10px] text-muted-foreground sm:block">
              /
            </kbd>
          </label>

          {/* On wide screens these filters live at the bottom of the views rail */}
          <div className="xl:hidden">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Filter and sort"
                className={cn(
                  "relative grid h-9 w-9 shrink-0 place-items-center rounded-lg border transition-colors",
                  filterCount ? "border-blue-500 bg-blue-50 text-blue-700" : "border-input text-muted-foreground hover:bg-muted"
                )}
              >
                <SlidersHorizontal className="h-4 w-4" />
                {filterCount ? (
                  <span className="absolute -right-1.5 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-blue-600 px-1 text-[10px] font-semibold text-white">
                    {filterCount}
                  </span>
                ) : null}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>Sort by</DropdownMenuLabel>
              <DropdownMenuRadioGroup value={filters.sort} onValueChange={(value) => onFilters({ sort: value as InboxFilters["sort"] })}>
                {SORT_OPTIONS.map((option) => (
                  <DropdownMenuRadioItem key={option.value} value={option.value}>
                    {option.label}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
              <DropdownMenuSeparator />
              <DropdownMenuLabel>Priority</DropdownMenuLabel>
              <DropdownMenuRadioGroup value={filters.priority} onValueChange={(value) => onFilters({ priority: value })}>
                <DropdownMenuRadioItem value="">Any priority</DropdownMenuRadioItem>
                {PRIORITY_OPTIONS.map((option) => (
                  <DropdownMenuRadioItem key={option.value} value={option.value}>
                    {option.label}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
              {chatbots.length > 1 ? (
                <div className="xl:hidden">
                  <DropdownMenuSeparator />
                  <DropdownMenuLabel>Chatbot</DropdownMenuLabel>
                  <DropdownMenuRadioGroup value={filters.chatbotId} onValueChange={(value) => onFilters({ chatbotId: value })}>
                    <DropdownMenuRadioItem value="">All chatbots</DropdownMenuRadioItem>
                    {chatbots.map((bot) => (
                      <DropdownMenuRadioItem key={bot.id} value={bot.id}>
                        {bot.name}
                      </DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                </div>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            aria-label="Refresh"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-input text-muted-foreground transition-colors hover:bg-muted"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>

        {activeChips.length ? (
          <div className="flex flex-wrap items-center gap-1.5">
            {activeChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={() => onFilters(chip.clear)}
                className="inline-flex h-6 max-w-full items-center gap-1 rounded-full border border-blue-200 bg-blue-50 pl-2.5 pr-1.5 text-xs font-medium text-blue-800 hover:bg-blue-100"
                aria-label={`Remove filter ${chip.label}`}
              >
                <span className="truncate">{chip.label}</span>
                <X className="h-3 w-3 shrink-0" />
              </button>
            ))}
            <button
              type="button"
              onClick={() => onFilters({ chatbotId: "", priority: "", q: "" })}
              className="text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
            >
              Clear all
            </button>
          </div>
        ) : null}

      </div>

      {/* Rows */}
      <ul aria-label="Conversations" className="scroll-thin min-h-0 flex-1 overflow-y-auto">
        {loading ? (
          Array.from({ length: 8 }).map((_, index) => (
            <li key={index} aria-hidden="true" className="flex gap-3 border-b border-border/70 px-3 py-3">
              <div className="h-9 w-9 animate-pulse rounded-full bg-muted" />
              <div className="flex-1 space-y-2 py-0.5">
                <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
                <div className="h-3 w-4/5 animate-pulse rounded bg-muted" />
              </div>
            </li>
          ))
        ) : items.length === 0 ? (
          <li className="px-6 py-14 text-center">
            <p className="text-sm font-medium">{activeChips.length ? "No conversations match" : `Nothing in ${queueLabel.toLowerCase()}`}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {activeChips.length ? "Try removing a filter or searching for something else." : "New chats will appear here as visitors start them."}
            </p>
            {activeChips.length ? (
              <button
                type="button"
                onClick={() => onFilters({ chatbotId: "", priority: "", q: "" })}
                className="mt-3 text-sm font-medium text-blue-700 hover:underline"
              >
                Clear filters
              </button>
            ) : null}
          </li>
        ) : (
          <>
            {items.map((conversation) => (
              <InboxRow
                key={conversation.id}
                now={now}
                conversation={conversation}
                selected={conversation.id === selectedId}
                onSelect={() => onSelect(conversation)}
              />
            ))}
            {hasMore ? (
              <li ref={sentinel} className="flex items-center justify-center gap-2 py-4 text-xs text-muted-foreground">
                {loadingMore ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                {loadingMore ? "Loading more…" : (
                  <button type="button" onClick={onLoadMore} className="font-medium text-blue-700 hover:underline">
                    Load more
                  </button>
                )}
              </li>
            ) : items.length > 20 ? (
              <li className="py-4 text-center text-xs text-muted-foreground">You&apos;ve reached the end</li>
            ) : null}
          </>
        )}
      </ul>
    </div>
  );
});

function InboxRow({
  conversation,
  now,
  selected,
  onSelect,
}: {
  conversation: InboxConversation;
  now: number;
  selected: boolean;
  onSelect: () => void;
}) {
  const last = conversation.messages?.[0];
  const unread = isUnread(conversation);
  const preview = (last?.content ? markdownToPreview(last.content) : "") || (last?.fileName ? "Sent a file" : "No messages yet");
  const online = isOnline(conversation);
  const urgent = conversation.priority === "URGENT" || conversation.priority === "HIGH";
  const leadTone = conversation.lead ? statusTone(conversation.lead.status) : null;

  return (
    <li data-conversation-id={conversation.id}>
      <button
        type="button"
        aria-current={selected ? "true" : undefined}
        onClick={onSelect}
        className={cn(
          "relative flex w-full gap-3 border-b border-border/70 px-3 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500",
          selected ? "bg-blue-50/70" : "hover:bg-muted/40"
        )}
      >
        {selected ? <span aria-hidden className="absolute inset-y-0 left-0 w-[3px] bg-blue-600" /> : null}
        <span className="relative shrink-0">
          <Avatar name={visitorName(conversation)} className="h-9 w-9" />
          {online ? (
            <span title="Online now" className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-500" />
          ) : null}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-2">
            <span className={cn("flex min-w-0 items-center gap-1.5 truncate text-sm", unread ? "font-bold" : "font-semibold")}>
              {unread ? <span aria-hidden className="h-2 w-2 shrink-0 rounded-full bg-blue-600" /> : null}
              <span className="truncate">{visitorName(conversation)}</span>
              {unread ? <span className="sr-only">Unread</span> : null}
            </span>
            <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
              {formatRelative(conversation.messages?.[0]?.createdAt || conversation.createdAt, now)}
            </span>
          </span>
          <span className="mt-0.5 flex items-center gap-1 text-sm text-muted-foreground">
            {last?.fileName ? <Paperclip className="h-3 w-3 shrink-0" /> : null}
            <span className="truncate">
              {last?.sender ? senderPrefix[last.sender] ?? "" : ""}
              {preview}
            </span>
          </span>
          <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {conversation.chatbot?.name ? (
              <span className="inline-flex max-w-[9rem] items-center gap-1 truncate text-[11px] text-muted-foreground">
                <Bot className="h-3 w-3 shrink-0" />
                <span className="truncate">{conversation.chatbot.name}</span>
              </span>
            ) : null}
            {conversationNeedsPerson(conversation) ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-1.5 py-px text-[10px] font-medium text-amber-800">
                <Hand className="h-2.5 w-2.5" />
                Needs a person
              </span>
            ) : !conversation.aiEnabled && conversation.assignedAgentId ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-foreground px-1.5 py-px text-[10px] font-medium text-white">
                <Hand className="h-2.5 w-2.5" />
                Human
              </span>
            ) : null}
            {urgent ? (
              <PriorityLabel priority={conversation.priority} className="inline-flex items-center gap-1 text-[11px]" />
            ) : null}
            {conversation.lead && leadTone ? (
              <span className={cn("inline-flex items-center gap-1 rounded-full border px-1.5 py-px text-[10px] font-medium", leadTone.badge)}>
                <span aria-hidden className={cn("h-1.5 w-1.5 rounded-full", leadTone.dot)} />
                Lead · {toTitle(conversation.lead.status)}
              </span>
            ) : null}
          </span>
        </span>
      </button>
    </li>
  );
}
