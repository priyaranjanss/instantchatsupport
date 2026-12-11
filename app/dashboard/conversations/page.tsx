"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Inbox } from "lucide-react";
import DashboardLayout from "@/components/dashboard-layout";
import { PremiumProtection } from "@/components/route-protection";
import { useRequireSubscription } from "@/components/subscription-context";
import { InboxViews } from "@/components/inbox/inbox-views";
import { InboxList } from "@/components/inbox/inbox-list";
import { InboxThread } from "@/components/inbox/inbox-thread";
import { InboxDetails } from "@/components/inbox/inbox-details";
import {
  DEFAULT_FILTERS,
  isUnread,
  type InboxConversation,
  type InboxFilters,
  type InboxQueue,
} from "@/components/inbox/types";
import { cn } from "@/lib/utils";
import { useLiveEvents } from "@/hooks/use-live-events";
import { PhoneAlerts } from "@/components/inbox/phone-alerts";

const PAGE_SIZE = 30;
// Live updates come over /api/live; polling is the fallback when the stream is down.
const LIST_POLL_MS = 10_000;
const MESSAGE_POLL_MS = 5_000;
const LIVE_SAFETY_POLL_MS = 60_000;

/** Runs `fn` now and every `ms`. By default it pauses while the tab is in the background. */
function useVisiblePolling(fn: () => void, ms: number, enabled = true, pauseWhenHidden = true) {
  const saved = useRef(fn);
  saved.current = fn;
  useEffect(() => {
    if (!enabled) return;
    let timer: ReturnType<typeof setInterval> | null = null;
    const start = () => {
      if (timer) clearInterval(timer);
      timer = setInterval(() => saved.current(), ms);
    };
    const onVisibility = () => {
      if (document.hidden && pauseWhenHidden) {
        if (timer) clearInterval(timer);
        timer = null;
      } else if (!document.hidden) {
        saved.current();
        start();
      }
    };
    start();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      if (timer) clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [ms, enabled, pauseWhenHidden]);
}

const isTyping = (target: EventTarget | null) => {
  const el = target as HTMLElement | null;
  return !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable);
};

export default function InboxPage() {
  const { guardAction } = useRequireSubscription();
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedId = searchParams.get("id");

  // Filters & list
  const [filters, setFilters] = useState<InboxFilters>(() => {
    const requested = searchParams.get("queue");
    const queue = (["open", "human", "waiting", "resolved", "closed", "all"] as const).includes(requested as InboxQueue)
      ? (requested as InboxQueue)
      : "open";
    return { ...DEFAULT_FILTERS, queue };
  });
  const [searchInput, setSearchInput] = useState("");
  const [items, setItems] = useState<InboxConversation[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [counts, setCounts] = useState<Partial<Record<InboxQueue, number>>>({});
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [chatbots, setChatbots] = useState<Array<{ id: string; name: string }>>([]);

  // Selection & thread
  const [selected, setSelected] = useState<InboxConversation | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [draft, setDraft] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const [notes, setNotes] = useState("");
  const [savingNotes, setSavingNotes] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const searchRef = useRef<HTMLInputElement>(null);
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const filtersKey = useMemo(() => JSON.stringify(filters), [filters]);
  const activeKey = useRef(filtersKey);
  activeKey.current = filtersKey;

  const buildUrl = useCallback(
    (after?: string | null) => {
      const params = new URLSearchParams({ view: "inbox", queue: filters.queue, sort: filters.sort, limit: String(PAGE_SIZE) });
      if (filters.chatbotId) params.set("chatbotId", filters.chatbotId);
      if (filters.priority) params.set("priority", filters.priority);
      if (filters.q) params.set("q", filters.q);
      if (after) params.set("cursor", after);
      return `/api/conversations?${params.toString()}`;
    },
    [filters]
  );

  /** First page. "reset" replaces the list; "refresh" merges new activity in and keeps pages already loaded. */
  const loadFirstPage = useCallback(
    async (mode: "reset" | "refresh") => {
      const key = filtersKey;
      if (mode === "reset") setLoading(true);
      try {
        const res = await fetch(buildUrl());
        if (!res.ok) return;
        const data = await res.json();
        if (activeKey.current !== key) return; // filters changed while this was in flight
        const first: InboxConversation[] = data.conversations || [];
        setCounts(data.counts || {});
        if (mode === "reset") {
          setItems(first);
          setCursor(data.nextCursor);
        } else {
          const ids = new Set(first.map((item) => item.id));
          const rest = itemsRef.current.slice(PAGE_SIZE).filter((item) => !ids.has(item.id));
          setItems([...first, ...rest]);
          // Only take the new cursor when no extra pages were loaded; otherwise keep paging from where we were.
          if (!rest.length) setCursor(data.nextCursor);
        }
        // Keep the open conversation in sync with fresh list data.
        setSelected((current) => {
          if (!current) return current;
          const fresh = first.find((item) => item.id === current.id);
          return fresh ? { ...current, ...fresh } : current;
        });
      } catch (error) {
        console.error("Inbox fetch error:", error);
      } finally {
        if (mode === "reset" && activeKey.current === key) setLoading(false);
      }
    },
    [buildUrl, filtersKey]
  );

  const loadMore = useCallback(async () => {
    if (!cursor || loadingMore) return;
    const key = filtersKey;
    setLoadingMore(true);
    try {
      const res = await fetch(buildUrl(cursor));
      if (!res.ok) return;
      const data = await res.json();
      if (activeKey.current !== key) return;
      setItems((prev) => {
        const ids = new Set(prev.map((item) => item.id));
        return [...prev, ...(data.conversations || []).filter((item: InboxConversation) => !ids.has(item.id))];
      });
      setCursor(data.nextCursor);
    } catch (error) {
      console.error("Inbox load-more error:", error);
    } finally {
      setLoadingMore(false);
    }
  }, [buildUrl, cursor, filtersKey, loadingMore]);

  // Reload from the top whenever a filter changes.
  useEffect(() => {
    loadFirstPage("reset");
  }, [loadFirstPage]);
  // Declared before use below; the live hook needs the selected conversation id.

  useEffect(() => {
    const unread = items.filter(isUnread).length;
    const base = "Inbox · Instant Chat Support";
    document.title = unread ? `(${unread}) ${base}` : base;
    return () => {
      document.title = base;
    };
  }, [items]);

  // Debounced search.
  useEffect(() => {
    const timer = setTimeout(() => {
      const q = searchInput.trim();
      setFilters((current) => (current.q === q ? current : { ...current, q }));
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const updateFilters = useCallback((patch: Partial<InboxFilters>) => {
    if ("q" in patch) setSearchInput(patch.q ?? "");
    setFilters((current) => ({ ...current, ...patch }));
  }, []);

  // Chatbots for the filter.
  useEffect(() => {
    fetch("/api/chatbots")
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => setChatbots(Array.isArray(data) ? data.map((bot: any) => ({ id: bot.id, name: bot.name })) : []))
      .catch(() => setChatbots([]));
  }, []);

  // Messages for the open conversation.
  const fetchMessages = useCallback(async (id: string) => {
    try {
      const res = await fetch(`/api/conversations/${id}/messages`);
      if (!res.ok) return;
      const data = await res.json();
      const list = data.messages || data;
      setMessages((current) => {
        const next = Array.isArray(list) ? list : [];
        // Avoid re-rendering the thread when nothing changed.
        return current.length === next.length && current[current.length - 1]?.id === next[next.length - 1]?.id ? current : next;
      });
    } catch (error) {
      console.error("Messages fetch error:", error);
    }
  }, []);

  const selectedId = selected?.id ?? null;
  useEffect(() => {
    if (!selectedId) return;
    setMessages([]);
    setLoadingMessages(true);
    fetchMessages(selectedId).finally(() => setLoadingMessages(false));
  }, [selectedId, fetchMessages]);
  const live = useLiveEvents(selectedId, {
    onInbox: () => loadFirstPage("refresh"),
    onMessages: (id) => {
      if (id === selectedId) fetchMessages(id);
    },
  });
  useVisiblePolling(() => loadFirstPage("refresh"), live ? LIVE_SAFETY_POLL_MS : LIST_POLL_MS, true, false);
  useVisiblePolling(
    () => selectedId && fetchMessages(selectedId),
    live ? LIVE_SAFETY_POLL_MS : MESSAGE_POLL_MS,
    Boolean(selectedId)
  );

  const select = useCallback((conversation: InboxConversation | null) => {
    setSelected(conversation);
    setDetailsOpen(false);
    setDraft("");
    setFile(null);
    setNotes(conversation?.notes || "");
    if (conversation) {
      const readAt = new Date().toISOString();
      setItems((prev) => prev.map((item) => (item.id === conversation.id ? { ...item, agentReadAt: readAt } : item)));
      fetch(`/api/conversations/${conversation.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agentReadAt: readAt }),
      }).catch(() => {});
    }
    if (conversation?.id === requestedId || (!conversation && !requestedId)) return;
    const params = new URLSearchParams(searchParams.toString());
    if (conversation) params.set("id", conversation.id);
    else params.delete("id");
    const next = params.toString();
    router.replace(next ? `/dashboard/conversations?${next}` : "/dashboard/conversations", { scroll: false });
  }, [requestedId, router, searchParams]);

  // The bell updates ?id= while this page is already open. Reading the param
  // on mount only left the thread on "Pick a conversation" until a reload.
  useEffect(() => {
    if (!requestedId || loading || selected?.id === requestedId) return;
    const inList = items.find((item) => item.id === requestedId);
    if (inList) {
      select(inList);
      return;
    }
    let cancelled = false;
    fetch(`/api/conversations/${requestedId}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        const { messages: thread, ...rest } = data;
        select({ ...rest, messages: thread?.length ? [thread[thread.length - 1]] : [] });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [requestedId, items, loading, select, selected?.id]);

  // Optimistic update of status / priority / AI / notes.
  const updateConversation = useCallback(
    async (patch: Partial<InboxConversation> & { takeOver?: boolean }) => {
      if (!selected) return;
      const id = selected.id;
      const { takeOver, ...fields } = patch;
      const optimistic = takeOver
        ? { ...fields, aiEnabled: false, status: "IN_PROGRESS", assignedAgentId: selected.assignedAgentId || "self" }
        : fields;
      setSelected((current) => (current && current.id === id ? { ...current, ...optimistic } : current));
      setItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...optimistic } : item)));
      try {
        const res = await fetch(`/api/conversations/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(takeOver ? { takeOver: true } : fields),
        });
        if (res.ok) {
          const saved = await res.json();
          const fields = {
            status: saved.status,
            priority: saved.priority,
            aiEnabled: saved.aiEnabled,
            assignedAgentId: saved.assignedAgentId ?? null,
            isResolved: saved.isResolved,
            notes: saved.notes,
            tags: saved.tags,
            updatedAt: saved.updatedAt,
          };
          setSelected((current) => (current && current.id === id ? { ...current, ...fields } : current));
        }
      } catch (error) {
        console.error("Update error:", error);
      } finally {
        loadFirstPage("refresh");
      }
    },
    [selected, loadFirstPage]
  );

  const sendMessage = useCallback(async () => {
    if (!selected) return;
    await guardAction(async () => {
      const content = draft.trim();
      const attachment = file;
      if (!content && !attachment) return;
      setDraft("");
      setFile(null);
      setSending(true);
      try {
        let fileUrl: string | null = null;
        let fileName: string | null = null;
        if (attachment) {
          const form = new FormData();
          form.append("file", attachment);
          form.append("chatbotId", selected.chatbotId);
          const upload = await fetch("/api/upload", { method: "POST", body: form });
          if (upload.ok) {
            const data = await upload.json();
            fileUrl = data.url;
            fileName = data.filename;
          }
        }
        const res = await fetch(`/api/conversations/${selected.id}/messages`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content, sender: "AGENT", fileUrl, fileName }),
        });
        if (res.ok) {
          await fetchMessages(selected.id);
          loadFirstPage("refresh");
        }
      } catch (error) {
        console.error("Send error:", error);
      } finally {
        setSending(false);
      }
    });
  }, [selected, draft, file, guardAction, fetchMessages, loadFirstPage]);

  const saveNotes = useCallback(async () => {
    setSavingNotes(true);
    try {
      await updateConversation({ notes });
    } finally {
      setSavingNotes(false);
    }
  }, [notes, updateConversation]);

  // Keyboard: "/" search, j / k move through the list, Esc closes details.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === "Escape") setDetailsOpen(false);
      if (isTyping(event.target)) return;
      if (event.key === "/") {
        event.preventDefault();
        searchRef.current?.focus();
      } else if (event.key === "j" || event.key === "k") {
        if (!items.length) return;
        const index = items.findIndex((item) => item.id === selectedId);
        const next = event.key === "j" ? Math.min(items.length - 1, index + 1) : Math.max(0, index - 1);
        const target = items[index === -1 ? 0 : next];
        if (target && target.id !== selectedId) {
          select(target);
          document.querySelector(`[data-conversation-id="${target.id}"]`)?.scrollIntoView({ block: "nearest" });
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [items, selectedId, select]);

  return (
    <PremiumProtection>
      <DashboardLayout title="Inbox" description="Every visitor conversation, live and past." fullHeight>
        <PhoneAlerts waitingCount={counts.human ?? 0} />
        <div
          className={cn(
            // The single phone column must be minmax(0,1fr): an implicit auto column grows to the widest
            // message or filename and pushes the thread and composer past the right edge at 375px.
            "console-panel relative grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)] overflow-hidden",
            "md:grid-cols-[320px_minmax(0,1fr)] xl:grid-cols-[208px_340px_minmax(0,1fr)] 2xl:grid-cols-[216px_360px_minmax(0,1fr)]"
          )}
        >
          {/* Views rail */}
          <div className="hidden min-h-0 border-r border-border bg-canvas/70 xl:flex xl:flex-col">
            <InboxViews
              queue={filters.queue}
              counts={counts}
              onQueue={(queue) => updateFilters({ queue })}
              chatbots={chatbots}
              chatbotId={filters.chatbotId}
              onChatbot={(chatbotId) => updateFilters({ chatbotId })}
              sort={filters.sort}
              onSort={(sort) => updateFilters({ sort })}
              priority={filters.priority}
              onPriority={(priority) => updateFilters({ priority })}
            />
          </div>

          {/* List */}
          <div className={cn("min-h-0 flex-col border-border md:flex md:border-r", selected ? "hidden" : "flex")}>
            <InboxList
              ref={searchRef}
              filters={filters}
              searchInput={searchInput}
              onSearchInput={setSearchInput}
              onFilters={updateFilters}
              counts={counts}
              chatbots={chatbots}
              items={items}
              selectedId={selectedId}
              onSelect={select}
              loading={loading}
              loadingMore={loadingMore}
              hasMore={Boolean(cursor)}
              onLoadMore={loadMore}
              onRefresh={() => loadFirstPage("refresh")}
            />
          </div>

          {/* Thread */}
          <div className={cn("min-h-0 min-w-0 flex-col", selected ? "flex" : "hidden md:flex")}>
            {selected && detailsOpen ? (
              <InboxDetails
                conversation={selected}
                notes={notes}
                onNotes={setNotes}
                savingNotes={savingNotes}
                onSaveNotes={saveNotes}
                onUpdate={updateConversation}
                onClose={() => setDetailsOpen(false)}
              />
            ) : selected ? (
              <InboxThread
                conversation={selected}
                messages={messages}
                loadingMessages={loadingMessages}
                draft={draft}
                onDraft={setDraft}
                file={file}
                onFile={setFile}
                sending={sending}
                onSend={sendMessage}
                onUpdate={updateConversation}
                onBack={() => select(null)}
                detailsOpen={detailsOpen}
                onToggleDetails={() => setDetailsOpen((open) => !open)}
              />
            ) : (
              <div className="m-auto max-w-xs px-6 text-center">
                <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-blue-50 text-blue-600 ring-1 ring-blue-100">
                  <Inbox className="h-6 w-6" />
                </span>
                <p className="mt-4 text-sm font-semibold">Pick a conversation</p>
                <p className="mt-1 text-sm text-muted-foreground">Read the thread, reply, or take over from the AI.</p>
                <p className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  <span>
                    <kbd className="rounded border border-border bg-white px-1 font-mono">/</kbd> search
                  </span>
                  <span>
                    <kbd className="rounded border border-border bg-white px-1 font-mono">j</kbd>{" "}
                    <kbd className="rounded border border-border bg-white px-1 font-mono">k</kbd> move
                  </span>
                </p>
              </div>
            )}
          </div>

        </div>
      </DashboardLayout>
    </PremiumProtection>
  );
}
