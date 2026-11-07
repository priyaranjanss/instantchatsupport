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
  if (role === "visitor" || role === "customer") return "bg-muted text-foreground";
  if (role === "bot") return "bg-accent text-accent-foreground";
  return "bg-navy text-white";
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
        <div className="px-4 py-10 text-center text-sm text-muted-foreground">No messages yet.</div>
      )
    );
  }

  return (
    <div className={cn("flex flex-col py-3", className)}>
      {messages.map((msg, i) => {
        const grouped = shouldGroup(messages[i - 1], msg);
        const time = formatTime(msg.createdAt);

        return (
          <div
            key={msg.id || i}
            className={cn(
              "group flex gap-3 px-5",
              grouped ? "py-0.5" : "pt-3 pb-0.5"
            )}
          >
            {grouped ? (
              <div className="w-8 shrink-0" />
            ) : (
              <div
                className={cn(
                  "grid h-8 w-8 shrink-0 place-items-center rounded-md text-xs font-medium",
                  avatarClass(msg.role)
                )}
              >
                {initials(msg.author)}
              </div>
            )}
            <div className="min-w-0 flex-1">
              {!grouped && (
                <div className="mb-1 flex items-baseline gap-2 leading-none">
                  <span className="text-sm font-medium text-foreground">{msg.author}</span>
                  {time && <span className="text-xs text-muted-foreground">{time}</span>}
                </div>
              )}
              <div className="whitespace-pre-wrap break-words text-sm leading-6 text-foreground">
                {msg.content}
              </div>
              {safeHref(msg.fileUrl) && (
                <a
                  href={safeHref(msg.fileUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
                >
                  <Paperclip className="h-3.5 w-3.5" />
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
