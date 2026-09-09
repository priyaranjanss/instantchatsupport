"use client";

import { Lead } from "@/types/lead";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Mail, Phone, Bot, Sparkles, DollarSign, ChevronRight, MoreVertical, Plus } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface LeadKanbanBoardProps {
  leads: Lead[];
  selectedLeadId?: string;
  onSelectLead: (lead: Lead) => void;
  onUpdateStatus: (leadId: string, status: string) => void;
  onOpenCreateDialog: () => void;
}

const STATUS_COLUMNS = [
  { id: "NEW", label: "New Leads", color: "bg-blue-500", border: "border-blue-500/30", bg: "bg-blue-500/5" },
  { id: "CONTACTED", label: "Contacted", color: "bg-indigo-500", border: "border-indigo-500/30", bg: "bg-indigo-500/5" },
  { id: "QUALIFIED", label: "Qualified", color: "bg-purple-500", border: "border-purple-500/30", bg: "bg-purple-500/5" },
  { id: "NEGOTIATING", label: "Negotiating", color: "bg-amber-500", border: "border-amber-500/30", bg: "bg-amber-500/5" },
  { id: "WON", label: "Won Deals", color: "bg-emerald-500", border: "border-emerald-500/30", bg: "bg-emerald-500/5" },
  { id: "LOST", label: "Lost", color: "bg-rose-500", border: "border-rose-500/30", bg: "bg-rose-500/5" },
];

export function LeadKanbanBoard({
  leads,
  selectedLeadId,
  onSelectLead,
  onUpdateStatus,
  onOpenCreateDialog,
}: LeadKanbanBoardProps) {
  const formatCurrency = (value?: number) => {
    if (!value) return "$0";
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(value);
  };

  return (
    <div className="flex gap-4 overflow-x-auto pb-2 pt-1 px-1 min-h-0 flex-1 h-full select-none">
      {STATUS_COLUMNS.map((column) => {
        const columnLeads = leads.filter((l) => l.status === column.id);
        const columnTotalValue = columnLeads.reduce((sum, l) => sum + (l.value || 0), 0);

        return (
          <div
            key={column.id}
            className="flex-shrink-0 w-80 rounded-xl border border-border bg-card/60 backdrop-blur-sm flex flex-col h-full min-h-0"
          >
            {/* Column Header */}
            <div className={`p-3.5 border-b border-border flex items-center justify-between rounded-t-xl ${column.bg}`}>
              <div className="flex items-center gap-2">
                <span className={`h-2.5 w-2.5 rounded-full ${column.color}`} />
                <h3 className="font-bold text-sm text-foreground">{column.label}</h3>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-background/80 text-muted-foreground border border-border">
                  {columnLeads.length}
                </span>
              </div>
              <div className="text-xs font-bold text-foreground">
                {formatCurrency(columnTotalValue)}
              </div>
            </div>

            {/* Column Cards Container */}
            <div className="p-3 space-y-3 overflow-y-auto flex-1 custom-scrollbar">
              {columnLeads.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-36 border border-dashed border-border rounded-lg text-center p-4">
                  <p className="text-xs text-muted-foreground font-medium">No leads in {column.label.toLowerCase()}</p>
                </div>
              ) : (
                columnLeads.map((lead) => {
                  const isSelected = selectedLeadId === lead.id;
                  return (
                    <div
                      key={lead.id}
                      onClick={() => onSelectLead(lead)}
                      className={`group relative p-3.5 rounded-lg border transition-all duration-200 cursor-pointer bg-card hover:shadow-md ${
                        isSelected
                          ? "border-primary ring-1 ring-primary/50 shadow-sm"
                          : "border-border hover:border-primary/40"
                      }`}
                    >
                      {/* Top row: Name & Avatar */}
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="h-8 w-8 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center flex-shrink-0 border border-primary/20">
                            {lead.name.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <h4 className="font-bold text-sm text-foreground truncate group-hover:text-primary transition-colors">
                              {lead.name}
                            </h4>
                            {lead.company && (
                              <p className="text-xs text-muted-foreground truncate">
                                {lead.position ? `${lead.position} @ ${lead.company}` : lead.company}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Quick Menu */}
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-foreground">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <div className="px-2 py-1 text-[10px] font-semibold text-muted-foreground uppercase">
                              Move to status
                            </div>
                            {STATUS_COLUMNS.map((targetCol) => (
                              <DropdownMenuItem
                                key={targetCol.id}
                                disabled={lead.status === targetCol.id}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onUpdateStatus(lead.id, targetCol.id);
                                }}
                                className="text-xs cursor-pointer"
                              >
                                <span className={`h-2 w-2 rounded-full mr-2 ${targetCol.color}`} />
                                {targetCol.label}
                              </DropdownMenuItem>
                            ))}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>

                      {/* Contact Info */}
                      <div className="space-y-1 mb-3 text-xs text-muted-foreground">
                        {lead.email && (
                          <div className="flex items-center gap-1.5 truncate">
                            <Mail className="h-3 w-3 shrink-0" />
                            <span className="truncate">{lead.email}</span>
                          </div>
                        )}
                        {lead.phone && (
                          <div className="flex items-center gap-1.5 truncate">
                            <Phone className="h-3 w-3 shrink-0" />
                            <span>{lead.phone}</span>
                          </div>
                        )}
                      </div>

                      {/* Value & AI Score Badges */}
                      <div className="flex items-center justify-between pt-2 border-t border-border/60 text-xs">
                        <div className="flex items-center gap-1 font-bold text-emerald-600 dark:text-emerald-400">
                          <span>{formatCurrency(lead.value)}</span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {lead.tags.includes("auto-captured") && (
                            <Badge variant="secondary" className="text-[10px] px-1.5 py-0 bg-blue-500/10 text-blue-600 border border-blue-500/20">
                              <Bot className="h-2.5 w-2.5 mr-0.5" /> AI
                            </Badge>
                          )}
                          {lead.probability && (
                            <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-amber-500/30 text-amber-600 dark:text-amber-400 bg-amber-500/5">
                              <Sparkles className="h-2.5 w-2.5 mr-0.5" /> {lead.probability}%
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
