"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, BookPlus, Bot, Check, Hand, MessageSquareText, Paperclip, PanelRight, RotateCcw, SendHorizontal, X } from "lucide-react";
import { Avatar, formatRelative } from "@/components/console/page";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ChatBubbles, type ChatBubbleMessage } from "@/components/inbox/chat-bubbles";
import { cn } from "@/lib/utils";
import { STATUS_OPTIONS, isClosedStatus, isOnline, visitorName, type InboxConversation } from "@/components/inbox/types";

const QUICK_REPLIES = [
  { group: "Greeting", texts: ["Hello! How can I help you today?", "Welcome! How may I assist you?"] },
  { group: "Support", texts: ["I understand, I'm checking the details now.", "Our team is working on your request."] },
  { group: "Closing", texts: ["Glad I could help! Let us know if you need anything else.", "Have a wonderful day!"] },
];

const HANDOFF_REASON_LABELS: Record<string, string> = {
  requested: "Visitor asked for a person",
  ai_limit: "AI replies used up for the month",
  conversation_limit: "Conversations used up for the month",
  message_limit: "Chat passed the plan's message limit",
  ai_unavailable: "The AI could not answer in time",
};

export function InboxThread({
  conversation,
  messages,
  loadingMessages,
  draft,
  onDraft,
  file,
  onFile,
  sending,
  onSend,
  onUpdate,
  onBack,
  detailsOpen,
  onToggleDetails,
}: {
  conversation: InboxConversation;
  messages: any[];
  loadingMessages: boolean;
  draft: string;
  onDraft: (value: string) => void;
  file: File | null;
  onFile: (file: File | null) => void;
  sending: boolean;
  onSend: () => void;
  onUpdate: (patch: Partial<InboxConversation> & { takeOver?: boolean }) => void;
  onBack: () => void;
  detailsOpen: boolean;
  onToggleDetails: () => void;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const name = visitorName(conversation);
  const closed = isClosedStatus(conversation.status);
  const online = isOnline(conversation);
  const takenOver = Boolean(conversation.assignedAgentId) && conversation.aiEnabled === false;

  // Stick to the newest message.
  useEffect(() => {
    const node = scrollRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messages.length, conversation.id]);

  // Grow the reply box with its content (up to a limit).
  useLayoutEffect(() => {
    const node = inputRef.current;
    if (!node) return;
    node.style.height = "auto";
    node.style.height = `${Math.min(node.scrollHeight, 160)}px`;
  }, [draft]);

  // One-tap fix: a good team reply becomes the bot's answer to the question before it.
  const [teach, setTeach] = useState<Record<string, "saving" | "saved" | "error">>({});
  const saveAsAnswer = async (messageId: string) => {
    setTeach((state) => ({ ...state, [messageId]: "saving" }));
    try {
      const response = await fetch(`/api/chatbots/${encodeURIComponent(conversation.chatbotId)}/teach`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messageId }),
      });
      setTeach((state) => ({ ...state, [messageId]: response.ok ? "saved" : "error" }));
    } catch {
      setTeach((state) => ({ ...state, [messageId]: "error" }));
    }
  };

  const bubbles: ChatBubbleMessage[] = messages.map((msg, index) => {
    const isAgent = msg.sender === "AGENT";
    const hasQuestion = isAgent && messages.slice(0, index).some((earlier) => earlier.sender === "USER" && earlier.content);
    const state = msg.taughtAt ? "saved" : teach[msg.id];
    return {
      id: msg.id,
      side: msg.sender === "USER" ? "visitor" : isAgent ? "agent" : "ai",
      author: msg.sender === "USER" ? name : isAgent ? "You" : "AI assistant",
      content: msg.content || "",
      createdAt: msg.createdAt,
      fileUrl: msg.fileUrl,
      fileName: msg.fileName,
      sources: Array.isArray(msg.sources) ? msg.sources : null,
      footer:
        hasQuestion && msg.content && !String(msg.id).startsWith("local") ? (
          state === "saved" ? (
            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700">
              <Check className="h-3 w-3" aria-hidden /> The bot now gives this answer
            </span>
          ) : (
            <button
              type="button"
              onClick={() => saveAsAnswer(msg.id)}
              disabled={state === "saving"}
              className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground disabled:opacity-60"
              title="Add the visitor's question and this reply to the knowledge base"
            >
              <BookPlus className="h-3 w-3" aria-hidden />
              {state === "saving" ? "Saving…" : state === "error" ? "Could not save. Try again" : "Save as the bot's answer"}
            </button>
          )
        ) : null,
    };
  });

  const canSend = Boolean(draft.trim() || file) && !sending;

  return (
    <section aria-label={`Conversation with ${name}`} className="flex min-h-0 flex-1 flex-col bg-white">
      {/* Header */}
      <header className="flex h-16 shrink-0 items-center gap-3 border-b border-border px-4">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to conversations"
          className="-ml-1 grid h-8 w-8 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted md:hidden"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <span className="relative shrink-0">
          <Avatar name={name} className="h-10 w-10" />
          {online ? <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-500" /> : null}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{name}</p>
          <p className="truncate text-xs text-muted-foreground">
            {online ? <span className="font-medium text-emerald-700">Online now</span> : `Active ${formatRelative(conversation.updatedAt)}`}
            {conversation.chatbot?.name ? ` · ${conversation.chatbot.name}` : ""}
            {typeof conversation.rating === "number" ? ` · Rated ${conversation.rating}/5` : " · No rating yet"}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <label className="sr-only" htmlFor="thread-status">
            Status
          </label>
          <select
            id="thread-status"
            value={conversation.status}
            onChange={(event) => onUpdate({ status: event.target.value })}
            className="native-select hidden h-8 w-auto text-xs lg:block"
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            role="switch"
            aria-checked={conversation.aiEnabled}
            aria-label={takenOver ? "You are replying. Hand back to AI." : "AI is replying. Take over."}
            onClick={() =>
              takenOver
                ? onUpdate({
                    aiEnabled: true,
                    assignedAgentId: null,
                    status: conversation.status === "IN_PROGRESS" ? "OPEN" : conversation.status,
                  })
                : onUpdate({ takeOver: true, aiEnabled: false, status: "IN_PROGRESS", assignedAgentId: conversation.assignedAgentId || "self" })
            }
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors",
              takenOver ? "border-foreground bg-foreground text-white hover:bg-foreground/90" : "border-border text-foreground hover:bg-muted"
            )}
          >
            {takenOver ? <Hand className="h-3.5 w-3.5" /> : <Bot className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{takenOver ? "You" : conversation.status === "WAITING_FOR_HUMAN" ? "Take over" : "AI on"}</span>
          </button>

          {closed ? (
            <Button size="sm" variant="outline" onClick={() => onUpdate({ status: "OPEN" })} className="h-8">
              <RotateCcw />
              <span className="hidden sm:inline">Reopen</span>
            </Button>
          ) : (
            <Button size="sm" onClick={() => onUpdate({ status: "RESOLVED" })} className="h-8">
              <Check />
              <span className="hidden sm:inline">Resolve</span>
            </Button>
          )}

          <button
            type="button"
            onClick={onToggleDetails}
            aria-pressed={detailsOpen}
            aria-label="Show details"
            title="Visitor, lead and notes"
            className="grid h-8 w-8 place-items-center rounded-md border border-border text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <PanelRight className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Handover note: why the chat came to a person and what it is about */}
      {conversation.handoffSummary && !closed && !takenOver ? (
        <div className="shrink-0 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900">
          <p className="font-semibold">
            {HANDOFF_REASON_LABELS[conversation.handoffReason || ""] || "Needs a person"} · AI summary
          </p>
          <p className="mt-0.5 whitespace-pre-line">{conversation.handoffSummary}</p>
        </div>
      ) : null}

      {/* Transcript */}
      <div ref={scrollRef} className="scroll-thin min-h-0 flex-1 overflow-y-auto bg-slate-50/70">
        {loadingMessages && messages.length === 0 ? (
          <div className="mx-auto w-full max-w-3xl space-y-3 px-6 py-6">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className={cn("h-10 animate-pulse rounded-2xl bg-muted", index % 2 ? "ml-auto w-1/2" : "w-2/3")} />
            ))}
          </div>
        ) : messages.length === 0 ? (
          <p className="p-10 text-center text-sm text-muted-foreground">No messages in this conversation yet.</p>
        ) : (
          <ChatBubbles messages={bubbles} />
        )}
      </div>

      {/* State notice */}
      {takenOver && !closed ? (
        <p className="flex shrink-0 items-center justify-center gap-2 border-t border-border bg-slate-50 px-4 py-1.5 text-xs text-slate-700">
          <Hand className="h-3.5 w-3.5" />
          You&apos;ve taken over. The AI stays quiet until you hand the chat back.
        </p>
      ) : closed ? (
        <p className="flex shrink-0 items-center justify-center gap-2 border-t border-border bg-slate-50 px-4 py-1.5 text-xs text-slate-700">
          <Check className="h-3.5 w-3.5" />
          This conversation is {conversation.status === "RESOLVED" ? "resolved" : "closed"}.
        </p>
      ) : null}

      {/* Composer */}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (canSend) onSend();
        }}
        className="shrink-0 border-t border-border bg-white px-4 py-3"
      >
        <div className="mx-auto w-full max-w-3xl">
          {file ? (
            <div className="mb-2 inline-flex max-w-full items-center gap-2 rounded-lg border border-border bg-slate-50 px-2.5 py-1.5 text-xs">
              <Paperclip className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              <span className="min-w-0 truncate">{file.name}</span>
              <button type="button" onClick={() => onFile(null)} aria-label="Remove attachment" className="text-muted-foreground hover:text-foreground">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : null}
          <div className="flex items-end gap-2 rounded-2xl border border-border bg-white p-1.5 pl-2 transition-colors focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-500">
            <input
              ref={fileRef}
              type="file"
              className="hidden"
              onChange={(event) => {
                onFile(event.target.files?.[0] ?? null);
                event.target.value = "";
              }}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              aria-label="Attach a file"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <Paperclip className="h-4 w-4" />
            </button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Quick replies"
                  title="Quick replies"
                  className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl px-2 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <MessageSquareText className="h-4 w-4" />
                  <span className="hidden md:inline">Quick replies</span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" side="top" className="w-72">
                {QUICK_REPLIES.map((group, index) => (
                  <div key={group.group}>
                    {index > 0 ? <DropdownMenuSeparator /> : null}
                    <DropdownMenuLabel>{group.group}</DropdownMenuLabel>
                    {group.texts.map((text) => (
                      <DropdownMenuItem
                        key={text}
                        onSelect={() => {
                          onDraft(draft ? `${draft} ${text}` : text);
                          requestAnimationFrame(() => inputRef.current?.focus());
                        }}
                      >
                        <span className="line-clamp-2">{text}</span>
                      </DropdownMenuItem>
                    ))}
                  </div>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <textarea
              ref={inputRef}
              value={draft}
              onChange={(event) => onDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  if (canSend) onSend();
                }
              }}
              rows={1}
              placeholder={`Message ${name}`}
              aria-label="Reply"
              className="max-h-40 min-h-9 flex-1 resize-none bg-transparent px-1 py-2 text-sm leading-5 outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-blue-500"
            />
            <Button type="submit" size="icon" disabled={!canSend} aria-label={sending ? "Sending" : "Send"} className="h-9 w-9 shrink-0 rounded-xl">
              <SendHorizontal />
            </Button>
          </div>
          <p className="mt-1.5 hidden px-1 text-[11px] text-muted-foreground sm:block">
            Enter to send · Shift + Enter for a new line
          </p>
        </div>
      </form>
    </section>
  );
}
