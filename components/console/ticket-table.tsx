"use client";

import { useRouter } from "next/navigation";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { MessageSquare, Signal, SignalHigh, SignalLow, SignalMedium } from "lucide-react";
import { Avatar, StatusBadge, formatRelative, toTitle } from "@/components/console/page";

const PRIORITY_ICON = { LOW: SignalLow, MEDIUM: SignalMedium, HIGH: SignalHigh, URGENT: Signal } as const;

/** Priority as a neutral signal-strength icon plus its name. */
export function PriorityLabel({ priority, className }: { priority?: string | null; className?: string }) {
  if (!priority) return <span className="text-muted-foreground">—</span>;
  const key = priority.toUpperCase() as keyof typeof PRIORITY_ICON;
  const Icon = PRIORITY_ICON[key] ?? SignalMedium;
  return (
    <span className={className ?? "inline-flex items-center gap-1.5 text-sm"}>
      <Icon className={className ? "h-3 w-3 text-slate-500" : "h-4 w-4 text-slate-500"} aria-hidden />
      <span className={key === "URGENT" || key === "HIGH" ? "font-medium" : "text-muted-foreground"}>{toTitle(priority)}</span>
    </span>
  );
}

export type VisitorTicket = {
  id: string;
  chatbotId: string;
  subject?: string;
  description?: string;
  name?: string;
  email?: string;
  status?: string;
  priority?: string;
  createdAt?: string;
  updatedAt?: string;
  chatbot?: { name?: string } | null;
  _count?: { messages?: number };
};

/** Visitor tickets table; rows open the ticket thread. */
export function TicketTable({ tickets, showChatbot = true }: { tickets: VisitorTicket[]; showChatbot?: boolean }) {
  const router = useRouter();
  return (
    <Table>
      <THead>
        <tr>
          <TH>Subject</TH>
          <TH>Requester</TH>
          {showChatbot ? <TH>Chatbot</TH> : null}
          <TH>Status</TH>
          <TH>Priority</TH>
          <TH className="text-right">Updated</TH>
        </tr>
      </THead>
      <TBody>
        {tickets.map((ticket) => (
          <TR
            key={ticket.id}
            className="cursor-pointer"
            onClick={() => router.push(`/dashboard/chatbots/${ticket.chatbotId}/tickets/${ticket.id}`)}
          >
            <TD className="max-w-[340px]">
              <p className="flex items-center gap-2">
                <span className="truncate font-medium">{ticket.subject || "Untitled"}</span>
                {ticket._count?.messages ? (
                  <span className="inline-flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
                    <MessageSquare className="h-3 w-3" />
                    {ticket._count.messages}
                  </span>
                ) : null}
              </p>
              {ticket.description ? (
                <p className="truncate text-xs text-muted-foreground">{ticket.description}</p>
              ) : null}
            </TD>
            <TD>
              <div className="flex items-center gap-2.5">
                <Avatar name={ticket.name || ticket.email || "Visitor"} className="h-7 w-7 text-[11px]" />
                <div className="min-w-0">
                  <p className="truncate">{ticket.name || "Visitor"}</p>
                  {ticket.email ? <p className="truncate text-xs text-muted-foreground">{ticket.email}</p> : null}
                </div>
              </div>
            </TD>
            {showChatbot ? <TD className="text-muted-foreground">{ticket.chatbot?.name || "—"}</TD> : null}
            <TD>
              <StatusBadge status={ticket.status} />
            </TD>
            <TD>
              <PriorityLabel priority={ticket.priority} />
            </TD>
            <TD className="whitespace-nowrap text-right text-muted-foreground">
              {formatRelative(ticket.updatedAt || ticket.createdAt)}
            </TD>
          </TR>
        ))}
      </TBody>
    </Table>
  );
}
