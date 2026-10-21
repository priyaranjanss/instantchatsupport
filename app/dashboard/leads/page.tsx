"use client";

import { alertDialog, confirmDialog } from "@/components/ui/app-dialog";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import DashboardLayout from "@/components/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { PremiumProtection } from "@/components/route-protection";
import { Lead, LeadStats, Chatbot } from "@/types/lead";
import { LeadKpiCards } from "@/components/leads/lead-kpi-cards";
import { LeadKanbanBoard } from "@/components/leads/lead-kanban-board";
import { LeadTableView } from "@/components/leads/lead-table-view";
import { LeadDetailPanel } from "@/components/leads/lead-detail-panel";
import { CreateLeadDialog } from "@/components/leads/create-lead-dialog";
import {
  Search,
  Plus,
  Download,
  LayoutGrid,
  Kanban,
  Table as TableIcon,
  Filter,
  RefreshCw,
  Mail,
  Bot,
  Inbox,
  X,
  Sparkles,
} from "lucide-react";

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
  const [viewMode, setViewMode] = useState<"split" | "kanban" | "table">("split");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [chatbotFilter, setChatbotFilter] = useState<string>("ALL");
  const [timeFilter, setTimeFilter] = useState<string>("ALL_TIME");
  const [conversationMessages, setConversationMessages] = useState<any[]>([]);

  useEffect(() => {
    fetchLeads();
    fetchStats();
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
      const token = localStorage.getItem("token");
      const params = new URLSearchParams();
      if (statusFilter !== "ALL") params.append("status", statusFilter);
      if (chatbotFilter !== "ALL") params.append("chatbotId", chatbotFilter);
      if (searchTerm) params.append("search", searchTerm);

      const response = await fetch(`/api/leads?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        setLeads(data);
        if (data.length > 0 && !selectedLead) {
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
      const token = localStorage.getItem("token");
      const response = await fetch(`/api/conversations/${conversationId}/messages`, {
        headers: { Authorization: `Bearer ${token}` },
      });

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

  const fetchStats = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch("/api/leads/stats", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        setStats(data);
      }
    } catch (error) {
      console.error("Failed to fetch stats:", error);
    }
  };

  const fetchChatbots = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch("/api/chatbots", {
        headers: { Authorization: `Bearer ${token}` },
      });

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
      const token = localStorage.getItem("token");
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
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
      const token = localStorage.getItem("token");
      const response = await fetch(`/api/leads/${selectedLead.id}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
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
      const token = localStorage.getItem("token");
      const response = await fetch(`/api/leads/${leadId}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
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
      const token = localStorage.getItem("token");
      const response = await fetch(`/api/leads/${leadToDelete.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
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

  const handleExportCSV = async () => {
    setIsExporting(true);
    try {
      const token = localStorage.getItem("token");
      const params = new URLSearchParams();
      if (statusFilter !== "ALL") params.append("status", statusFilter);
      if (chatbotFilter !== "ALL") params.append("chatbotId", chatbotFilter);

      const response = await fetch(`/api/leads/export?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `ics-leads-${new Date().toISOString().split("T")[0]}.csv`;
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
    if (viewMode !== "split") {
      setIsDetailDrawerOpen(true);
    }
  };

  if (loading) {
    return (
      <PremiumProtection>
        <DashboardLayout title="Leads & Pipeline" description="Manage AI-captured leads and CRM pipeline">
          <div className="flex flex-col items-center justify-center h-64 gap-3">
            <RefreshCw className="h-8 w-8 text-primary animate-spin" />
            <p className="text-sm font-medium text-muted-foreground">Loading leads workspace...</p>
          </div>
        </DashboardLayout>
      </PremiumProtection>
    );
  }

  return (
    <PremiumProtection>
      <DashboardLayout title="Leads & Pipeline" description="AI-powered lead capture, tracking, and CRM management">
        <div className="flex flex-col min-h-0 flex-1 space-y-4">
          {/* KPI Cards Header */}
          <LeadKpiCards stats={stats} autoCapturedCount={autoCapturedCount} />

          {/* Action Toolbar & Filters */}
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 p-3 rounded-xl border border-border bg-card shadow-2xs">
            {/* Left: Search & Filter Dropdowns */}
            <div className="flex flex-wrap items-center gap-2 flex-1">
              {/* Search Box */}
              <div className="relative min-w-[200px] flex-1 sm:flex-initial">
                <Input
                  placeholder="Search name, email, company..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8 h-9 text-xs"
                />
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              </div>

              {/* Status Filter */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-9 border border-border bg-background rounded-md px-2.5 py-1 text-xs font-semibold text-foreground focus:ring-1 focus:ring-primary focus:outline-none"
              >
                <option value="ALL">All Statuses</option>
                <option value="NEW">New</option>
                <option value="CONTACTED">Contacted</option>
                <option value="QUALIFIED">Qualified</option>
                <option value="NEGOTIATING">Negotiating</option>
                <option value="WON">Won</option>
                <option value="LOST">Lost</option>
              </select>

              {/* Chatbot Source Filter */}
              <select
                value={chatbotFilter}
                onChange={(e) => setChatbotFilter(e.target.value)}
                className="h-9 border border-border bg-background rounded-md px-2.5 py-1 text-xs font-semibold text-foreground focus:ring-1 focus:ring-primary focus:outline-none max-w-[160px] truncate"
              >
                <option value="ALL">All Chatbots</option>
                {chatbots.map((bot) => (
                  <option key={bot.id} value={bot.id}>
                    {bot.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Right: View Mode Toggle & Primary Actions */}
            <div className="flex items-center gap-2 justify-between sm:justify-end">
              {/* View Switcher */}
              <div className="flex items-center p-1 rounded-lg bg-muted border border-border gap-0.5">
                <button
                  onClick={() => setViewMode("split")}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-bold transition-all ${
                    viewMode === "split"
                      ? "bg-card text-primary shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <LayoutGrid className="h-4 w-4 shrink-0" />
                  {viewMode === "split" && <span>Split</span>}
                </button>
                <button
                  onClick={() => setViewMode("kanban")}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-bold transition-all ${
                    viewMode === "kanban"
                      ? "bg-card text-primary shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Kanban className="h-4 w-4 shrink-0" />
                  {viewMode === "kanban" && <span>Kanban</span>}
                </button>
                <button
                  onClick={() => setViewMode("table")}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-bold transition-all ${
                    viewMode === "table"
                      ? "bg-card text-primary shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <TableIcon className="h-4 w-4 shrink-0" />
                  {viewMode === "table" && <span>Table</span>}
                </button>
              </div>

              {/* CSV Export Button */}
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportCSV}
                disabled={isExporting}
                className="h-9 text-xs font-bold border-border hover:bg-muted"
              >
                <Download className="h-3.5 w-3.5 mr-1.5" />
                {isExporting ? "Exporting..." : "Export CSV"}
              </Button>

              {/* Create Lead Button */}
              <Button
                size="sm"
                onClick={() => setShowCreateDialog(true)}
                className="h-9 bg-primary hover:bg-primary/90 text-xs font-bold"
              >
                <Plus className="h-4 w-4 mr-1" />
                New Lead
              </Button>
            </div>
          </div>

          {/* VIEW MODE 1: SPLIT MASTER-DETAIL VIEW */}
          {viewMode === "split" && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 min-h-0 flex-1 h-full overflow-hidden">
              {/* Left Column: Leads Master List */}
              <div className="md:col-span-4 lg:col-span-4 rounded-xl border border-border bg-card flex flex-col overflow-hidden shadow-2xs">
                <div className="p-3 border-b border-border bg-muted/30 flex items-center justify-between">
                  <span className="text-xs font-bold text-foreground">
                    Leads List ({leads.length})
                  </span>
                  <Badge variant="outline" className="text-[10px] bg-background">
                    {autoCapturedCount} AI Captured
                  </Badge>
                </div>

                <div className="flex-1 overflow-y-auto divide-y divide-border custom-scrollbar">
                  {leads.length === 0 ? (
                    <div className="flex flex-col items-center justify-center p-8 text-center h-full">
                      <Inbox className="h-10 w-10 text-muted-foreground/30 mb-2" />
                      <p className="text-xs font-bold text-foreground">No leads found</p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        AI will automatically capture leads from customer chats.
                      </p>
                    </div>
                  ) : (
                    leads.map((lead) => {
                      const isSelected = selectedLead?.id === lead.id;
                      return (
                        <div
                          key={lead.id}
                          onClick={() => setSelectedLead(lead)}
                          className={`p-3.5 cursor-pointer transition-all duration-150 relative ${
                            isSelected
                              ? "bg-card font-semibold"
                              : "hover:bg-muted/40"
                          }`}
                        >
                          {isSelected && (
                            <span className="absolute left-0 top-0 bottom-0 w-1 bg-primary rounded-r-xs" />
                          )}
                          <div className="flex items-start justify-between gap-2">
                            {/* Left Column: Avatar + Name & Email */}
                            <div className="flex items-start gap-3 min-w-0 flex-1">
                              <div className="h-9 w-9 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center shrink-0 border border-primary/20">
                                {lead.name.charAt(0).toUpperCase()}
                              </div>

                              <div className="min-w-0 flex-1">
                                <h4 className="font-bold text-xs text-foreground truncate">
                                  {lead.name}
                                </h4>
                                <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-0.5 truncate">
                                  <Mail className="h-3 w-3 shrink-0" />
                                  <span className="truncate">{lead.email || "No email"}</span>
                                </div>
                              </div>
                            </div>

                            {/* Right Column: Badges on Top, Date Below */}
                            <div className="flex flex-col items-end gap-1 shrink-0">
                              <div className="flex items-center gap-1">
                                {lead.tags.includes("auto-captured") && (
                                  <Badge className="text-[9px] px-1.5 py-0 bg-primary text-primary-foreground font-semibold">
                                    AI
                                  </Badge>
                                )}
                                <Badge variant="outline" className="text-[10px] font-semibold px-2 py-0.5">
                                  {lead.status}
                                </Badge>
                              </div>

                              <span className="text-[10px] text-muted-foreground whitespace-nowrap">
                                {new Date(lead.createdAt).toLocaleDateString("en-US", {
                                  month: "short",
                                  day: "numeric",
                                })}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Right Column: Lead Details Panel */}
              <div className="md:col-span-8 lg:col-span-8 flex flex-col h-full min-h-0">
                <LeadDetailPanel
                  lead={selectedLead}
                  conversationMessages={conversationMessages}
                  onUpdateLead={handleUpdateLead}
                  onDeleteLead={() => handleDeleteLead()}
                />
              </div>
            </div>
          )}

          {/* VIEW MODE 2: KANBAN BOARD */}
          {viewMode === "kanban" && (
            <LeadKanbanBoard
              leads={leads}
              selectedLeadId={selectedLead?.id}
              onSelectLead={handleSelectLead}
              onUpdateStatus={handleUpdateLeadStatus}
              onOpenCreateDialog={() => setShowCreateDialog(true)}
            />
          )}

          {/* VIEW MODE 3: DATA TABLE */}
          {viewMode === "table" && (
            <LeadTableView
              leads={leads}
              selectedLeadId={selectedLead?.id}
              onSelectLead={handleSelectLead}
              onUpdateStatus={handleUpdateLeadStatus}
              onDeleteLead={(l) => handleDeleteLead(l)}
            />
          )}
        </div>

        {/* Slide-over / Modal Detail Drawer for Kanban and Table Modes */}
        {isDetailDrawerOpen && selectedLead && viewMode !== "split" && createPortal(
          <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-xs flex justify-end">
            <div className="w-full max-w-2xl h-full p-4 bg-background">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-muted-foreground uppercase">
                  Lead Detail View
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setIsDetailDrawerOpen(false)}
                  className="h-8 w-8"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <LeadDetailPanel
                lead={selectedLead}
                conversationMessages={conversationMessages}
                onUpdateLead={handleUpdateLead}
                onDeleteLead={() => handleDeleteLead()}
                onCloseMobile={() => setIsDetailDrawerOpen(false)}
              />
            </div>
          </div>,
          document.body
        )}

        {/* Create Lead Modal Dialog */}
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
