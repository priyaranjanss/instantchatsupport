"use client";

import { Lead } from "@/types/lead";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Avatar, EmptyState, formatRelative } from "@/components/console/page";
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
        </tr>
      </THead>
      <TBody>
        {leads.map((lead) => (
          <TR
            key={lead.id}
            onClick={() => onSelectLead(lead)}
            className={cn("cursor-pointer", selectedLeadId === lead.id && "bg-blue-50/60 hover:bg-blue-50/60")}
          >
            <TD>
              <div className="flex items-center gap-3">
                <Avatar name={lead.name} />
                <div className="min-w-0">
                  <p className="truncate font-medium">{lead.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{lead.email || lead.phone || "No contact details"}</p>
                </div>
              </div>
            </TD>
            <TD className="text-muted-foreground">{lead.company || "—"}</TD>
            <TD onClick={(event) => event.stopPropagation()}>
              <StageSelect
                label={`Stage for ${lead.name}`}
                value={lead.status}
                onChange={(value) => onUpdateStatus(lead.id, value)}
                className="w-36"
              />
            </TD>
            <TD className="text-right tabular-nums">{lead.value ? formatLeadValue(lead.value) : "—"}</TD>
            <TD className="text-muted-foreground">{lead.chatbot?.name || "—"}</TD>
            <TD className="whitespace-nowrap text-right text-muted-foreground">{formatRelative(lead.createdAt)}</TD>
          </TR>
        ))}
      </TBody>
    </Table>
  );
}
