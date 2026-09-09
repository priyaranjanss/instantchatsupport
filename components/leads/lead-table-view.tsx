"use client";

import { Lead } from "@/types/lead";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Mail, Phone, Bot, ExternalLink, Trash2, ArrowUpDown, MessageSquare, ChevronRight } from "lucide-react";

interface LeadTableViewProps {
  leads: Lead[];
  selectedLeadId?: string;
  onSelectLead: (lead: Lead) => void;
  onUpdateStatus: (leadId: string, status: string) => void;
  onDeleteLead: (lead: Lead) => void;
}

export function LeadTableView({
  leads,
  selectedLeadId,
  onSelectLead,
  onUpdateStatus,
  onDeleteLead,
}: LeadTableViewProps) {
  const formatCurrency = (value?: number) => {
    if (!value) return "$0";
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(value);
  };

  const getStatusBadge = (status: string) => {
    const config: Record<string, { label: string; style: string }> = {
      NEW: { label: "New", style: "bg-blue-500/10 text-blue-600 border-blue-500/30" },
      CONTACTED: { label: "Contacted", style: "bg-indigo-500/10 text-indigo-600 border-indigo-500/30" },
      QUALIFIED: { label: "Qualified", style: "bg-purple-500/10 text-purple-600 border-purple-500/30" },
      NEGOTIATING: { label: "Negotiating", style: "bg-amber-500/10 text-amber-600 border-amber-500/30" },
      WON: { label: "Won", style: "bg-emerald-500/10 text-emerald-600 border-emerald-500/30" },
      LOST: { label: "Lost", style: "bg-rose-500/10 text-rose-600 border-rose-500/30" },
    };
    const item = config[status] || { label: status, style: "bg-muted text-muted-foreground" };
    return (
      <Badge variant="outline" className={`font-semibold text-xs px-2.5 py-0.5 ${item.style}`}>
        {item.label}
      </Badge>
    );
  };

  if (leads.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-12 border border-border rounded-xl bg-card text-center">
        <Bot className="h-12 w-12 text-muted-foreground/40 mb-3" />
        <h3 className="font-bold text-base text-foreground">No leads found</h3>
        <p className="text-xs text-muted-foreground mt-1 max-w-sm">
          No leads match your current search or filter criteria. Try adjusting your filters.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-sm">
      <table className="w-full text-left text-xs">
        <thead className="bg-muted/60 text-muted-foreground font-semibold border-b border-border uppercase tracking-wider">
          <tr>
            <th className="py-3.5 px-4">Lead Name</th>
            <th className="py-3.5 px-4">Status</th>
            <th className="py-3.5 px-4">Contact Info</th>
            <th className="py-3.5 px-4">Source Chatbot</th>
            <th className="py-3.5 px-4 text-right">Est. Value</th>
            <th className="py-3.5 px-4 text-center">AI Score</th>
            <th className="py-3.5 px-4">Created Date</th>
            <th className="py-3.5 px-4 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border font-medium">
          {leads.map((lead) => {
            const isSelected = selectedLeadId === lead.id;
            return (
              <tr
                key={lead.id}
                onClick={() => onSelectLead(lead)}
                className="group cursor-pointer transition-colors hover:bg-muted/40 bg-card"
              >
                {/* Lead Name & Avatar */}
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center shrink-0 border border-primary/20">
                      {lead.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="font-bold text-sm text-foreground group-hover:text-primary transition-colors flex items-center gap-1.5">
                        {lead.name}
                        {lead.tags.includes("auto-captured") && (
                          <Badge className="text-[9px] px-1.5 py-0 bg-blue-500 text-white">
                            AI
                          </Badge>
                        )}
                      </div>
                      {lead.company && (
                        <div className="text-xs text-muted-foreground">
                          {lead.position ? `${lead.position} @ ${lead.company}` : lead.company}
                        </div>
                      )}
                    </div>
                  </div>
                </td>

                {/* Status Dropdown / Badge */}
                <td className="py-3.5 px-4" onClick={(e) => e.stopPropagation()}>
                  <select
                    value={lead.status}
                    onChange={(e) => onUpdateStatus(lead.id, e.target.value)}
                    className="border border-border bg-background rounded-md px-2 py-1 text-xs font-semibold text-foreground focus:ring-1 focus:ring-primary focus:outline-none"
                  >
                    <option value="NEW">New</option>
                    <option value="CONTACTED">Contacted</option>
                    <option value="QUALIFIED">Qualified</option>
                    <option value="NEGOTIATING">Negotiating</option>
                    <option value="WON">Won</option>
                    <option value="LOST">Lost</option>
                  </select>
                </td>

                {/* Contact Info */}
                <td className="py-3.5 px-4">
                  <div className="space-y-0.5 text-muted-foreground">
                    {lead.email ? (
                      <div className="flex items-center gap-1.5 text-foreground">
                        <Mail className="h-3 w-3 text-muted-foreground" />
                        <span>{lead.email}</span>
                      </div>
                    ) : (
                      <span className="text-muted-foreground/60 italic">No email</span>
                    )}
                    {lead.phone && (
                      <div className="flex items-center gap-1.5">
                        <Phone className="h-3 w-3 text-muted-foreground" />
                        <span>{lead.phone}</span>
                      </div>
                    )}
                  </div>
                </td>

                {/* Source Chatbot */}
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-1.5">
                    <Bot className="h-3.5 w-3.5 text-primary" />
                    <span className="font-semibold text-foreground">{lead.chatbot?.name}</span>
                  </div>
                </td>

                {/* Est Value */}
                <td className="py-3.5 px-4 text-right font-bold text-emerald-600 dark:text-emerald-400">
                  {formatCurrency(lead.value)}
                </td>

                {/* AI Score */}
                <td className="py-3.5 px-4 text-center">
                  {lead.probability ? (
                    <span className="inline-flex items-center gap-1 font-bold text-amber-600 dark:text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
                      {lead.probability}%
                    </span>
                  ) : (
                    <span className="text-muted-foreground/50">—</span>
                  )}
                </td>

                {/* Created Date */}
                <td className="py-3.5 px-4 text-muted-foreground whitespace-nowrap">
                  {new Date(lead.createdAt).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </td>

                {/* Actions */}
                <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onSelectLead(lead)}
                      className="h-8 px-2 text-xs text-primary hover:bg-primary/10"
                    >
                      View Details
                      <ChevronRight className="h-3.5 w-3.5 ml-1" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onDeleteLead(lead)}
                      className="h-8 w-8 text-rose-500 hover:text-rose-600 hover:bg-rose-500/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
