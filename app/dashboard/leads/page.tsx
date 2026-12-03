"use client";

import { alertDialog, confirmDialog } from "@/components/ui/app-dialog";
import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import DashboardLayout from "@/components/dashboard-layout";
import { Button } from "@/components/ui/button";
import { PremiumProtection } from "@/components/route-protection";
import { Lead, LeadStats, Chatbot } from "@/types/lead";
import { LeadKpiCards, formatLeadValue } from "@/components/leads/lead-kpi-cards";
import { StageRail } from "@/components/leads/lead-stage";
import { LeadKanbanBoard } from "@/components/leads/lead-kanban-board";
import { LeadTableView } from "@/components/leads/lead-table-view";
import { LeadDetailPanel } from "@/components/leads/lead-detail-panel";
import { CreateLeadDialog } from "@/components/leads/create-lead-dialog";
import { LoadingRows, Panel, SearchField, Segmented, Toolbar } from "@/components/console/page";

export default function LeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [stats, setStats] = useState<LeadStats | null>(null);
  const [chatbots, setChatbots] = useState<Chatbot[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [isDetailDrawerOpen, setIsDetailDrawerOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // Filters & Views
  const [viewMode, setViewMode] = useState<"kanban" | "table">("table");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [chatbotFilter, setChatbotFilter] = useState<string>("ALL");
  const [timeFilter, setTimeFilter] = useState<string>("ALL_TIME");
  const [conversationMessages, setConversationMessages] = useState<any[]>([]);
  const [stageValues, setStageValues] = useState<Record<string, number>>({});

  useEffect(() => {
    fetchLeads();
    fetchChatbots();
  }, [statusFilter, searchTerm, chatbotFilter]);

  useEffect(() => {
    if (selectedLead?.conversation?.id) {
      fetchConversationMessages(selectedLead.conversation.id);
    } else {
      setConversationMessages([]);
    }
  }, [selectedLead]);

  const fetchLeads = async () => {
    try {
      const params = new URLSearchParams();
      if (statusFilter !== "ALL") params.append("status", statusFilter);
      if (chatbotFilter !== "ALL") params.append("chatbotId", chatbotFilter);
      if (searchTerm) params.append("search", searchTerm);

      const response = await fetch(`/api/leads?${params.toString()}`);

      if (response.ok) {
        const data = await response.json();
        const rows: Lead[] = Array.isArray(data) ? data : [];
        setLeads(rows);
        // Totals come from this same list, so the cards cannot show 0 while the table has rows.
        if (statusFilter === "ALL" && !searchTerm && chatbotFilter === "ALL") {
          applyLeadSummary(rows);
        }
        const requestedId = new URLSearchParams(window.location.search).get("id");
        const requested = requestedId && Array.isArray(data) ? data.find((lead: Lead) => lead.id === requestedId) : null;
        if (requested) {
          setSelectedLead(requested);
          setIsDetailDrawerOpen(true);
        } else if (data.length > 0 && !selectedLead) {
          setSelectedLead(data[0]);
        }
      }
    } catch (error) {
      console.error("Failed to fetch leads:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchConversationMessages = async (conversationId: string) => {
    try {
      const response = await fetch(`/api/conversations/${conversationId}/messages`);

      if (response.ok) {
        const data = await response.json();
        const messages = data.messages || data;
        setConversationMessages(Array.isArray(messages) ? messages : []);
      }
    } catch (error) {
      console.error("Failed to fetch conversation messages:", error);
      setConversationMessages([]);
    }
  };

  const applyLeadSummary = (rows: Lead[]) => {
    const statusBreakdown: Record<string, number> = {
      NEW: 0, CONTACTED: 0, QUALIFIED: 0, NEGOTIATING: 0, WON: 0, LOST: 0,
    };
    let totalValue = 0;
    let weightedValue = 0;
    let confidence = 0;
    const stageValuesNext: Record<string, number> = {};
    for (const lead of rows) {
      const status = (lead.status || "NEW").toUpperCase();
      const bucket = status in statusBreakdown ? status : "NEW";
      statusBreakdown[bucket] += 1;
      const value = lead.value || 0;
      totalValue += value;
      weightedValue += value * ((lead.probability || 0) / 100);
      confidence += lead.probability || 0;
      stageValuesNext[bucket] = (stageValuesNext[bucket] || 0) + value;
    }
    const wonLeads = statusBreakdown.WON;
    setStageValues(stageValuesNext);
    setStats({
      totalLeads: rows.length,
      newLeads: statusBreakdown.NEW,
      qualifiedLeads: statusBreakdown.QUALIFIED,
      wonLeads,
      lostLeads: statusBreakdown.LOST,
      totalValue,
      weightedValue,
      conversionRate: rows.length ? ((wonLeads / rows.length) * 100).toFixed(2) : "0",
      avgConfidence: rows.length ? Math.round(confidence / rows.length) : 0,
      statusBreakdown,
    });
  };

  const fetchStats = async () => {
    try {
      const response = await fetch("/api/leads");
      if (!response.ok) return;
      const data = await response.json();
      if (Array.isArray(data)) applyLeadSummary(data);
    } catch (error) {
      console.error("Failed to fetch stats:", error);
    }
  };

  const fetchChatbots = async () => {
    try {
      const response = await fetch("/api/chatbots");

      if (response.ok) {
        const data = await response.json();
        setChatbots(data);
      }
    } catch (error) {
      console.error("Failed to fetch chatbots:", error);
    }
  };

  const handleCreateLead = async (leadData: any) => {
    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(leadData),
      });

      if (response.ok) {
        await fetchLeads();
        await fetchStats();
      }
    } catch (error) {
      console.error("Failed to create lead:", error);
    }
  };

  const handleUpdateLead = async (updates: Partial<Lead>) => {
    if (!selectedLead) return;

    try {
      const response = await fetch(`/api/leads/${selectedLead.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(updates),
      });

      if (response.ok) {
        const updated = await response.json();
        setSelectedLead(updated);
        setLeads((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
        await fetchStats();
      }
    } catch (error) {
      console.error("Failed to update lead:", error);
    }
  };

  const handleUpdateLeadStatus = async (leadId: string, newStatus: string) => {
    try {
      const response = await fetch(`/api/leads/${leadId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: newStatus }),
      });

      if (response.ok) {
        const updated = await response.json();
        if (selectedLead?.id === leadId) {
          setSelectedLead(updated);
        }
        setLeads((prev) => prev.map((l) => (l.id === leadId ? updated : l)));
        await fetchStats();
      }
    } catch (error) {
      console.error("Failed to update lead status:", error);
    }
  };

  const handleDeleteLead = async (targetLead?: Lead) => {
    const leadToDelete = targetLead || selectedLead;
    if (!leadToDelete) return;

    const confirmed = await confirmDialog({
      title: "Delete lead?",
      description: `"${leadToDelete.name}" will be permanently deleted. This action cannot be undone.`,
      confirmText: "Delete lead",
      tone: "destructive",
    });
    if (!confirmed) return;

    try {
      const response = await fetch(`/api/leads/${leadToDelete.id}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (response.ok) {
        if (selectedLead?.id === leadToDelete.id) {
          setSelectedLead(null);
          setIsDetailDrawerOpen(false);
        }
        await fetchLeads();
        await fetchStats();
      } else {
        const data = await response.json().catch(() => ({}));
        void alertDialog({ title: "Something went wrong", description: data.error || "Failed to delete lead", tone: "error" });
      }
    } catch (error: any) {
      console.error("Failed to delete lead:", error);
      void alertDialog({ title: "Something went wrong", description: error.message || "Failed to delete lead", tone: "error" });
    }
  };

  const handleExport = async (format: "csv" | "pdf") => {
    setIsExporting(true);
    try {
      const params = new URLSearchParams();
      params.set("format", format);
      if (statusFilter !== "ALL") params.append("status", statusFilter);
      if (chatbotFilter !== "ALL") params.append("chatbotId", chatbotFilter);

      const response = await fetch(`/api/leads/export?${params.toString()}`);

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `ics-leads-${new Date().toISOString().split("T")[0]}.${format}`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
      }
    } catch (error) {
      console.error("Failed to export CSV:", error);
    } finally {
      setIsExporting(false);
    }
  };

  const autoCapturedCount = leads.filter((l) => l.tags?.includes("auto-captured")).length;

  const handleSelectLead = (lead: Lead) => {
    setSelectedLead(lead);
    setIsDetailDrawerOpen(true);
  };

  return (
    <PremiumProtection>
      <DashboardLayout
        title="Leads"
        description="Contacts captured from conversations, organised as a sales pipeline."
        wide
        actions={
          <>
            <Button variant="outline" onClick={() => handleExport("csv")} disabled={isExporting}>
              {isExporting ? "Exporting…" : "Export CSV"}
            </Button>
            <Button variant="outline" onClick={() => handleExport("pdf")} disabled={isExporting}>
              Export PDF
            </Button>
            <Button onClick={() => setShowCreateDialog(true)}>New lead</Button>
          </>
        }
      >
        <LeadKpiCards stats={stats} autoCapturedCount={autoCapturedCount} loading={loading} />

        <StageRail
          counts={stats?.statusBreakdown ?? {}}
          values={Object.keys(stageValues).length ? stageValues : undefined}
          selected={statusFilter}
          onSelect={setStatusFilter}
          formatValue={formatLeadValue}
        />

        <Toolbar>
          <SearchField value={searchTerm} onChange={setSearchTerm} placeholder="Search name, email, company" className="sm:w-72" />
          <select
            aria-label="Chatbot"
            value={chatbotFilter}
            onChange={(e) => setChatbotFilter(e.target.value)}
            className="native-select w-auto min-w-[160px] max-w-[220px]"
          >
            <option value="ALL">All chatbots</option>
            {chatbots.map((bot) => (
              <option key={bot.id} value={bot.id}>
                {bot.name}
              </option>
            ))}
          </select>
          <Segmented
            label="View"
            value={viewMode === "kanban" ? "kanban" : "table"}
            onChange={(value) => setViewMode(value)}
            options={[
              { value: "table", label: "Table" },
              { value: "kanban", label: "Board" },
            ]}
          />
          {statusFilter !== "ALL" ? (
            <Button variant="ghost" size="sm" className="h-9 text-muted-foreground" onClick={() => setStatusFilter("ALL")}>
              Clear stage filter
            </Button>
          ) : null}
        </Toolbar>

        {viewMode === "kanban" ? (
          <div className="flex h-[640px] min-h-0 flex-col">
            <LeadKanbanBoard
              leads={leads}
              selectedLeadId={isDetailDrawerOpen ? selectedLead?.id : undefined}
              onSelectLead={handleSelectLead}
              onUpdateStatus={handleUpdateLeadStatus}
              onOpenCreateDialog={() => setShowCreateDialog(true)}
            />
          </div>
        ) : (
          <Panel flush>
            {loading ? (
              <LoadingRows rows={5} />
            ) : (
              <LeadTableView
                leads={leads}
                selectedLeadId={isDetailDrawerOpen ? selectedLead?.id : undefined}
                onSelectLead={handleSelectLead}
                onUpdateStatus={handleUpdateLeadStatus}
                onDeleteLead={(lead) => handleDeleteLead(lead)}
              />
            )}
          </Panel>
        )}

        {isDetailDrawerOpen &&
          selectedLead &&
          createPortal(
            <div className="fixed inset-0 z-[100] flex justify-end">
              <div aria-hidden className="absolute inset-0 bg-slate-950/40" onClick={() => setIsDetailDrawerOpen(false)} />
              <div role="dialog" aria-label={`Lead ${selectedLead.name}`} className="relative h-full w-full max-w-lg border-l border-border shadow-xl">
                <LeadDetailPanel
                  lead={selectedLead}
                  conversationMessages={conversationMessages}
                  onUpdateLead={handleUpdateLead}
                  onDeleteLead={() => handleDeleteLead()}
                  onClose={() => setIsDetailDrawerOpen(false)}
                />
              </div>
            </div>,
            document.body
          )}

        <CreateLeadDialog
          open={showCreateDialog}
          onOpenChange={setShowCreateDialog}
          chatbots={chatbots}
          onCreateLead={handleCreateLead}
        />
      </DashboardLayout>
    </PremiumProtection>
  );
}
