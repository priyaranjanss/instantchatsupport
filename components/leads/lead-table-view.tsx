"use client";

import { Lead } from "@/types/lead";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Avatar, EmptyState, formatRelative } from "@/components/console/page";
import { Button } from "@/components/ui/button";
import { formatLeadValue } from "@/components/leads/lead-kpi-cards";
import { StageSelect } from "@/components/leads/lead-stage";
import { cn } from "@/lib/utils";

interface LeadTableViewProps {
  leads: Lead[];
  selectedLeadId?: string;
  onSelectLead: (lead: Lead) => void;
  onUpdateStatus: (leadId: string, status: string) => void;
  onDeleteLead: (lead: Lead) => void;
}

export function LeadTableView({ leads, selectedLeadId, onSelectLead, onUpdateStatus }: LeadTableViewProps) {
  if (leads.length === 0) {
    return <EmptyState title="No leads found" description="Try adjusting your search or filters." />;
  }

  return (
    <Table>
      <THead>
        <tr>
          <TH>Lead</TH>
          <TH>Company</TH>
          <TH>Stage</TH>
          <TH className="text-right">Value</TH>
          <TH>Chatbot</TH>
          <TH className="text-right">Added</TH>
          <TH className="text-right">
            <span className="sr-only">Actions</span>
          </TH>
        </tr>
      </THead>
      <TBody>
        {leads.map((lead) => (
          // Only the name and the View button open details; clicking elsewhere in the row does nothing.
          <TR key={lead.id} className={cn(selectedLeadId === lead.id && "bg-blue-50/60 hover:bg-blue-50/60")}>
            <TD className="max-w-[18rem]">
              <div className="flex items-center gap-3">
                <Avatar name={lead.name} />
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() => onSelectLead(lead)}
                    className="block max-w-full truncate text-left font-medium hover:text-blue-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                  >
                    {lead.name}
                  </button>
                  <p className="truncate text-xs text-muted-foreground">{lead.email || lead.phone || "No contact details"}</p>
                </div>
              </div>
            </TD>
            <TD className="max-w-[14rem] truncate text-muted-foreground" title={lead.company || undefined}>{lead.company || "—"}</TD>
            <TD>
              <StageSelect
                label={`Stage for ${lead.name}`}
                value={lead.status}
                onChange={(value) => onUpdateStatus(lead.id, value)}
                className="w-36"
              />
            </TD>
            <TD className="text-right tabular-nums">{lead.value ? formatLeadValue(lead.value) : "—"}</TD>
            <TD className="max-w-[12rem] truncate text-muted-foreground">{lead.chatbot?.name || "—"}</TD>
            <TD className="whitespace-nowrap text-right text-muted-foreground">{formatRelative(lead.createdAt)}</TD>
            <TD className="text-right">
              <Button variant="outline" size="sm" onClick={() => onSelectLead(lead)} aria-label={`View ${lead.name}`}>
                View
              </Button>
            </TD>
          </TR>
        ))}
      </TBody>
    </Table>
  );
}
