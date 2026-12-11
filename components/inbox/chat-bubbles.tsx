"use client";

import type { ReactNode } from "react";
import { Bot, Paperclip } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn, safeHref } from "@/lib/utils";

export type ChatSide = "visitor" | "ai" | "agent";

export interface ChatBubbleMessage {
  id: string;
  side: ChatSide;
  author: string;
  content: string;
  createdAt?: string;
  fileUrl?: string | null;
  fileName?: string | null;
  /** Knowledge documents an AI answer was drawn from. */
  sources?: Array<{ title: string; url: string | null }> | null;
  /** Extra control under the bubble (e.g. "Save as the bot's answer"). */
  footer?: ReactNode;
}

const GROUP_GAP_MS = 5 * 60 * 1000;

const dayKey = (value?: string) => (value ? new Date(value).toDateString() : "");

function dayLabel(value?: string) {
  if (!value) return "";
  const date = new Date(value);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return date.toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: date.getFullYear() === today.getFullYear() ? undefined : "numeric",
  });
}

const timeLabel = (value?: string) =>
  value ? new Date(value).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";

function MessageBody({ content, invert }: { content: string; invert: boolean }) {
  return (
    <div
      className={cn(
        "break-words [&_ol]:my-1 [&_ol]:list-decimal [&_ol]:pl-4 [&_p]:m-0 [&_p+p]:mt-2 [&_strong]:font-semibold [&_ul]:my-1 [&_ul]:list-disc [&_ul]:pl-4",
        invert && "[&_a]:underline"
      )}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children }) => {
            const safe = safeHref(href);
            if (!safe) return <span>{children}</span>;
            return (
              <a href={safe} target="_blank" rel="noopener noreferrer">
                {children}
              </a>
            );
          },
        }}
      >
        {content.replace(/\n/g, "  \n")}
      </ReactMarkdown>
    </div>
  );
}

const initials = (name: string) => {
  const parts = (name || "?").trim().split(/[\s._@-]+/).filter(Boolean);
  return (parts.length > 1 ? parts[0][0] + parts[1][0] : (parts[0] || "?").slice(0, 1)).toUpperCase();
};

/** Chat transcript: visitor on the left, your side (AI and team) on the right, grouped by sender and day. */
export function ChatBubbles({ messages }: { messages: ChatBubbleMessage[] }) {
  return (
    <ol className="mx-auto flex w-full max-w-3xl flex-col px-4 py-5 sm:px-6">
      {messages.map((message, index) => {
        const prev = messages[index - 1];
        const next = messages[index + 1];
        const newDay = !prev || dayKey(prev.createdAt) !== dayKey(message.createdAt);
        const sameAsPrev =
          !newDay &&
          prev?.side === message.side &&
          prev?.author === message.author &&
          (!prev.createdAt || !message.createdAt || +new Date(message.createdAt) - +new Date(prev.createdAt) < GROUP_GAP_MS);
        const sameAsNext =
          next &&
          dayKey(next.createdAt) === dayKey(message.createdAt) &&
          next.side === message.side &&
          next.author === message.author &&
          (!next.createdAt || !message.createdAt || +new Date(next.createdAt) - +new Date(message.createdAt) < GROUP_GAP_MS);
        const ours = message.side !== "visitor";
        const href = safeHref(message.fileUrl);

        return (
          <li key={message.id} className="flex flex-col">
            {newDay ? (
              <div className="my-4 flex items-center gap-3 first:mt-0">
                <span className="h-px flex-1 bg-border" />
                <span className="text-[11px] font-medium text-muted-foreground">{dayLabel(message.createdAt)}</span>
                <span className="h-px flex-1 bg-border" />
              </div>
            ) : null}

            <div className={cn("flex items-end gap-2", ours ? "justify-end" : "justify-start", sameAsPrev ? "mt-1" : "mt-3")}>
              {/* Visitor avatar on the last bubble of a group */}
              {!ours ? (
                sameAsNext ? (
                  <span className="w-7 shrink-0" />
                ) : (
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-muted text-[11px] font-semibold text-muted-foreground">
                    {initials(message.author)}
                  </span>
                )
              ) : null}

              <div className={cn("flex max-w-[78%] flex-col", ours ? "items-end" : "items-start")}>
                <div
                  className={cn(
                    "rounded-2xl px-3.5 py-2 text-sm leading-6 shadow-sm",
                    message.side === "visitor" && "border border-border bg-white text-foreground",
                    message.side === "ai" && "border border-blue-100 bg-blue-50 text-slate-900",
                    message.side === "agent" && "bg-blue-600 text-white",
                    ours ? (sameAsNext ? "rounded-br-md" : "rounded-br-sm") : sameAsNext ? "rounded-bl-md" : "rounded-bl-sm",
                    ours ? sameAsPrev && "rounded-tr-md" : sameAsPrev && "rounded-tl-md"
                  )}
                >
                  {message.content ? (
                    message.side === "visitor" ? (
                      <p className="whitespace-pre-wrap break-words">{message.content}</p>
                    ) : (
                      <MessageBody content={message.content} invert={message.side === "agent"} />
                    )
                  ) : null}
                  {href ? (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={cn(
                        "mt-1 flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium",
                        message.side === "agent" ? "bg-white/15 text-white hover:bg-white/25" : "bg-black/[0.04] text-foreground hover:bg-black/[0.07]"
                      )}
                    >
                      <Paperclip className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{message.fileName || "Attachment"}</span>
                    </a>
                  ) : null}
                </div>

                {message.side === "ai" && message.sources && message.sources.length > 0 ? (
                  <p className="mt-1 max-w-full truncate px-1 text-[11px] text-muted-foreground">
                    From:{" "}
                    {message.sources.map((source, i) => {
                      const link = safeHref(source.url);
                      return (
                        <span key={`${source.title}-${i}`}>
                          {i > 0 ? " · " : ""}
                          {link ? (
                            <a href={link} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
                              {source.title}
                            </a>
                          ) : (
                            source.title
                          )}
                        </span>
                      );
                    })}
                  </p>
                ) : null}
                {message.footer ? <div className="mt-1 px-1">{message.footer}</div> : null}
                {!sameAsNext ? (
                  <p className={cn("mt-1 flex items-center gap-1 px-1 text-[11px] text-muted-foreground", ours && "flex-row-reverse")}>
                    {message.side === "ai" ? <Bot className="h-3 w-3" aria-hidden /> : null}
                    <span>{message.author}</span>
                    <span aria-hidden>·</span>
                    <time dateTime={message.createdAt}>{timeLabel(message.createdAt)}</time>
                  </p>
                ) : null}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
