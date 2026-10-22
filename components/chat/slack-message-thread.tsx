"use client";

import { ReactNode } from "react";
import { Paperclip } from "lucide-react";
import { cn, safeHref } from "@/lib/utils";

export type SlackChatRole = "visitor" | "bot" | "agent" | "support" | "customer";

export interface SlackChatMessage {
  id?: string;
  content: ReactNode;
  createdAt?: string | Date;
  role: SlackChatRole;
  author: string;
  fileUrl?: string | null;
  fileName?: string | null;
}

function initials(name: string) {
  const trimmed = (name || "?").trim();
  const parts = trimmed.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return (trimmed[0] || "?").toUpperCase();
}

function formatTime(value?: string | Date) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function shouldGroup(prev: SlackChatMessage | undefined, current: SlackChatMessage) {
  if (!prev || prev.role !== current.role || prev.author !== current.author) return false;
  if (!prev.createdAt || !current.createdAt) return true;
  const a = new Date(prev.createdAt).getTime();
  const b = new Date(current.createdAt).getTime();
  if (Number.isNaN(a) || Number.isNaN(b)) return true;
  return b - a < 5 * 60 * 1000;
}

function avatarClass(role: SlackChatRole) {
  if (role === "visitor" || role === "customer") {
    return "bg-[#173D4D]/10 text-[#173D4D]";
  }
  return "bg-[#173D4D] text-white";
}

export function SlackMessageThread({
  messages,
  className,
  empty,
}: {
  messages: SlackChatMessage[];
  className?: string;
  empty?: ReactNode;
}) {
  if (!messages.length) {
    return (
      empty || (
        <div className="px-3 py-8 text-center text-xs text-muted-foreground">No messages yet.</div>
      )
    );
  }

  return (
    <div className={cn("flex flex-col py-1", className)}>
      {messages.map((msg, i) => {
        const grouped = shouldGroup(messages[i - 1], msg);
        const time = formatTime(msg.createdAt);

        return (
          <div
            key={msg.id || i}
            className={cn(
              "group flex gap-2 px-3 hover:bg-muted/40",
              grouped ? "py-0.5" : "pt-2 pb-0.5"
            )}
          >
            {grouped ? (
              <div className="w-9 shrink-0" />
            ) : (
              <div
                className={cn(
                  "h-9 w-9 shrink-0 rounded-[6px] flex items-center justify-center text-[11px] font-semibold",
                  avatarClass(msg.role)
                )}
              >
                {initials(msg.author)}
              </div>
            )}
            <div className="min-w-0 flex-1">
              {!grouped && (
                <div className="flex items-baseline gap-2 leading-none mb-0.5">
                  <span className="text-[13px] font-semibold text-foreground">{msg.author}</span>
                  {time && <span className="text-[11px] text-muted-foreground">{time}</span>}
                </div>
              )}
              <div className="text-[13px] leading-relaxed text-foreground whitespace-pre-wrap break-words">
                {msg.content}
              </div>
              {safeHref(msg.fileUrl) && (
                <a
                  href={safeHref(msg.fileUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[#173D4D] hover:underline"
                >
                  <Paperclip className="h-3 w-3" />
                  {msg.fileName || "Attachment"}
                </a>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
