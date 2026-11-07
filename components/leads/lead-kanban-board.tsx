"use client";

import { Lead } from "@/types/lead";
import { formatLeadValue } from "@/components/leads/lead-kpi-cards";
import { cn } from "@/lib/utils";
import { statusTone } from "@/components/console/tones";

interface LeadKanbanBoardProps {
  leads: Lead[];
  selectedLeadId?: string;
  onSelectLead: (lead: Lead) => void;
  onUpdateStatus: (leadId: string, status: string) => void;
  onOpenCreateDialog: () => void;
}

export const LEAD_STATUSES = [
  { id: "NEW", label: "New" },
  { id: "CONTACTED", label: "Contacted" },
  { id: "QUALIFIED", label: "Qualified" },
  { id: "NEGOTIATING", label: "Negotiating" },
  { id: "WON", label: "Won" },
  { id: "LOST", label: "Lost" },
] as const;

/** Pipeline board. Cards move between stages by drag and drop. */
export function LeadKanbanBoard({ leads, selectedLeadId, onSelectLead, onUpdateStatus }: LeadKanbanBoardProps) {
  return (
    <div className="scroll-thin flex min-h-0 flex-1 gap-3 overflow-x-auto overflow-y-hidden pb-2">
      {LEAD_STATUSES.map((column) => {
        const columnLeads = leads.filter((lead) => lead.status === column.id);
        const total = columnLeads.reduce((sum, lead) => sum + (lead.value || 0), 0);
        const tone = statusTone(column.id);
        return (
          <section
            key={column.id}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              const id = event.dataTransfer.getData("text/lead-id");
              if (id) onUpdateStatus(id, column.id);
            }}
            className="relative flex min-h-0 w-72 shrink-0 flex-col overflow-hidden rounded-xl border border-border bg-slate-50"
          >
            <span aria-hidden className={cn("absolute inset-x-0 top-0 h-[3px]", tone.bar)} />
            <header className="flex items-center justify-between px-3 pb-2.5 pt-3.5">
              <p className="flex items-center gap-2 text-sm font-medium">
                <span aria-hidden className={cn("h-2 w-2 rounded-full", tone.dot)} />
                {column.label}
                <span className={cn("rounded-full border px-1.5 text-[11px] font-medium tabular-nums", tone.badge)}>
                  {columnLeads.length}
                </span>
              </p>
              <span className="text-xs tabular-nums text-muted-foreground">{formatLeadValue(total)}</span>
            </header>
            <div className="scroll-thin min-h-0 flex-1 space-y-2 overflow-y-auto px-2 pb-2">
              {columnLeads.length === 0 ? (
                <p className="rounded-md border border-dashed border-border px-3 py-6 text-center text-xs text-muted-foreground">
                  Drop leads here
                </p>
              ) : (
                columnLeads.map((lead) => (
                  <button
                    key={lead.id}
                    type="button"
                    draggable
                    onDragStart={(event) => event.dataTransfer.setData("text/lead-id", lead.id)}
                    onClick={() => onSelectLead(lead)}
                    className={cn(
                      "block w-full rounded-lg border bg-white p-3 text-left shadow-sm transition-colors",
                      selectedLeadId === lead.id ? "border-blue-500 ring-1 ring-blue-500" : "border-border hover:border-slate-300"
                    )}
                  >
                    <p className="truncate text-sm font-medium">{lead.name}</p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {lead.company || lead.email || "No company"}
                    </p>
                    <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                      <span className="truncate">{lead.chatbot?.name}</span>
                      {lead.value ? <span className="font-medium tabular-nums text-foreground">{formatLeadValue(lead.value)}</span> : null}
                    </div>
                  </button>
                ))
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
