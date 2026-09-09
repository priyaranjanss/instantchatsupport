"use client";

import { useState, useEffect } from "react";
import { Lead } from "@/types/lead";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Mail,
  Phone,
  Bot,
  Calendar,
  DollarSign,
  User,
  Building,
  Briefcase,
  Sparkles,
  MessageSquare,
  Activity,
  Trash2,
  ExternalLink,
  Save,
  Clock,
  ChevronLeft,
  Tag,
  Target,
  Zap,
  X,
} from "lucide-react";
import { SlackMessageThread, SlackChatMessage } from "@/components/chat/slack-message-thread";

interface LeadDetailPanelProps {
  lead: Lead | null;
  conversationMessages: any[];
  onUpdateLead: (updates: Partial<Lead>) => Promise<void>;
  onDeleteLead: () => Promise<void>;
  onCloseMobile?: () => void;
  onClose?: () => void;
}

export function LeadDetailPanel({
  lead,
  conversationMessages,
  onUpdateLead,
  onDeleteLead,
  onCloseMobile,
  onClose,
}: LeadDetailPanelProps) {
  const [activeTab, setActiveTab] = useState<"overview" | "ai_notes" | "chat" | "timeline">("overview");
  const [notesInput, setNotesInput] = useState(lead?.notes || "");
  const [valueInput, setValueInput] = useState(lead?.value ? String(lead.value) : "");
  const [isSavingNotes, setIsSavingNotes] = useState(false);

  useEffect(() => {
    if (lead) {
      setNotesInput(lead.notes || "");
      setValueInput(lead.value ? String(lead.value) : "");
    }
  }, [lead]);

  if (!lead) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-8 text-center text-muted-foreground border border-border rounded-xl bg-card shadow-2xs">
        <div className="h-14 w-14 rounded-2xl bg-muted/50 border border-border flex items-center justify-center mb-3">
          <Bot className="h-7 w-7 text-muted-foreground/50" />
        </div>
        <h3 className="text-base font-bold text-foreground">No Lead Selected</h3>
        <p className="text-xs text-muted-foreground max-w-xs mt-1 leading-relaxed">
          Select a lead from the list or board to view profile data, AI insights, and chat transcripts.
        </p>
      </div>
    );
  }

  const formatCurrency = (val?: number) => {
    if (!val) return "$0";
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(val);
  };

  const handleSaveNotesAndValue = async () => {
    setIsSavingNotes(true);
    try {
      const numValue = valueInput ? parseFloat(valueInput) : undefined;
      await onUpdateLead({
        notes: notesInput,
        value: isNaN(numValue as number) ? lead.value : numValue,
      });
    } finally {
      setIsSavingNotes(false);
    }
  };

  return (
    <div className="flex flex-col h-full min-h-0 bg-card border border-border rounded-xl overflow-hidden shadow-xs">
      {/* Mobile Back Bar / Header Toolbar */}
      {(onCloseMobile || onClose) && (
        <div className="px-4 py-2.5 border-b border-border bg-muted/30 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {onCloseMobile && (
              <Button variant="ghost" size="sm" onClick={onCloseMobile} className="text-xs md:hidden h-8 px-2">
                <ChevronLeft className="h-4 w-4 mr-1" /> Back
              </Button>
            )}
            <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              Lead Profile Details
            </span>
          </div>

          {onClose && (
            <Button variant="ghost" size="icon" onClick={onClose} className="h-7 w-7 text-muted-foreground hover:text-foreground">
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
      )}

      {/* Profile Header */}
      <div className="p-5 border-b border-border bg-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 text-primary font-bold text-lg flex items-center justify-center shrink-0 border border-primary/20 shadow-2xs">
              {lead.name.charAt(0).toUpperCase()}
            </div>

            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-bold text-foreground tracking-tight">{lead.name}</h2>
                {lead.tags.includes("auto-captured") && (
                  <Badge variant="secondary" className="bg-primary/10 text-primary border border-primary/20 text-[10px] px-2 py-0.5 font-semibold flex items-center gap-1">
                    <Bot className="h-3 w-3" /> AI Captured
                  </Badge>
                )}
              </div>

              <p className="text-xs text-muted-foreground mt-0.5 font-medium">
                {lead.position ? `${lead.position} ` : ""}
                {lead.company ? `@ ${lead.company}` : "No company listed"}
              </p>
            </div>
          </div>

          {/* Quick Actions & Status Picker */}
          <div className="flex items-center gap-2">
            <select
              value={lead.status}
              onChange={(e) => onUpdateLead({ status: e.target.value })}
              className="border border-border bg-muted/40 hover:bg-muted/70 transition-colors rounded-lg px-3 py-1.5 text-xs font-bold text-foreground focus:ring-1 focus:ring-primary focus:outline-none cursor-pointer"
            >
              <option value="NEW">Status: New</option>
              <option value="CONTACTED">Status: Contacted</option>
              <option value="QUALIFIED">Status: Qualified</option>
              <option value="NEGOTIATING">Status: Negotiating</option>
              <option value="WON">Status: Won</option>
              <option value="LOST">Status: Lost</option>
            </select>

            <Button
              variant="outline"
              size="sm"
              onClick={onDeleteLead}
              className="h-8 text-rose-500 hover:text-rose-600 hover:bg-rose-500/10 border-border text-xs font-semibold"
            >
              <Trash2 className="h-3.5 w-3.5 mr-1" /> Delete
            </Button>
          </div>
        </div>

        {/* Compact Key Stats Ribbon */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 p-3 rounded-xl bg-muted/30 border border-border/60 text-xs">
          <div className="space-y-0.5">
            <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Est. Value</span>
            <div className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
              {formatCurrency(lead.value)}
            </div>
          </div>

          <div className="space-y-0.5">
            <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">AI Score</span>
            <div className="flex items-center gap-1 text-sm font-bold text-amber-600 dark:text-amber-400">
              <Sparkles className="h-3.5 w-3.5" />
              {lead.probability ? `${lead.probability}%` : "N/A"}
            </div>
          </div>

          <div className="space-y-0.5">
            <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Source Bot</span>
            <div className="text-xs font-bold text-foreground truncate flex items-center gap-1">
              <Bot className="h-3.5 w-3.5 text-primary shrink-0" />
              <span className="truncate">{lead.chatbot?.name || "Direct"}</span>
            </div>
          </div>

          <div className="space-y-0.5">
            <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Created</span>
            <div className="text-xs font-medium text-foreground">
              {new Date(lead.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
            </div>
          </div>
        </div>
      </div>

      {/* Segmented Control Navigation Tabs */}
      <div className="p-3 border-b border-border bg-card">
        <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-muted/50 border border-border/50">
          {[
            { id: "overview", label: "Overview", icon: User },
            { id: "ai_notes", label: "AI & Notes", icon: Sparkles },
            { id: "chat", label: `Chat (${conversationMessages.length})`, icon: MessageSquare },
            { id: "timeline", label: "Timeline", icon: Activity },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center justify-center gap-1.5 py-1.5 px-2 text-xs font-semibold rounded-lg transition-all ${
                  isActive
                    ? "bg-card text-foreground shadow-2xs border border-border/40 font-bold"
                    : "text-muted-foreground hover:text-foreground hover:bg-card/50"
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Content Body */}
      <div className="flex-1 min-h-0 overflow-y-auto p-5 custom-scrollbar space-y-6">
        {/* TAB 1: OVERVIEW */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            {/* Linear-Style Property Grid Table */}
            <div>
              <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-1.5">
                <User className="h-3.5 w-3.5 text-primary" /> Contact Details
              </h3>

              <div className="border border-border/80 rounded-xl bg-card divide-y divide-border/60 overflow-hidden text-xs">
                {/* Email Row */}
                <div className="flex items-center justify-between p-3 hover:bg-muted/20 transition-colors">
                  <div className="flex items-center gap-2 text-muted-foreground font-semibold w-1/3 min-w-[120px]">
                    <Mail className="h-3.5 w-3.5 text-muted-foreground/70" />
                    <span>Email Address</span>
                  </div>
                  <div className="font-medium text-foreground truncate text-right">
                    {lead.email ? (
                      <a href={`mailto:${lead.email}`} className="text-primary hover:underline font-bold">
                        {lead.email}
                      </a>
                    ) : (
                      <span className="text-muted-foreground/60 italic">Not provided</span>
                    )}
                  </div>
                </div>

                {/* Phone Row */}
                <div className="flex items-center justify-between p-3 hover:bg-muted/20 transition-colors">
                  <div className="flex items-center gap-2 text-muted-foreground font-semibold w-1/3 min-w-[120px]">
                    <Phone className="h-3.5 w-3.5 text-muted-foreground/70" />
                    <span>Phone Number</span>
                  </div>
                  <div className="font-medium text-foreground text-right">
                    {lead.phone ? (
                      <a href={`tel:${lead.phone}`} className="text-primary hover:underline font-bold">
                        {lead.phone}
                      </a>
                    ) : (
                      <span className="text-muted-foreground/60 italic">Not provided</span>
                    )}
                  </div>
                </div>

                {/* Company Row */}
                <div className="flex items-center justify-between p-3 hover:bg-muted/20 transition-colors">
                  <div className="flex items-center gap-2 text-muted-foreground font-semibold w-1/3 min-w-[120px]">
                    <Building className="h-3.5 w-3.5 text-muted-foreground/70" />
                    <span>Company</span>
                  </div>
                  <div className="font-bold text-foreground text-right">
                    {lead.company || "N/A"}
                  </div>
                </div>

                {/* Job Position Row */}
                <div className="flex items-center justify-between p-3 hover:bg-muted/20 transition-colors">
                  <div className="flex items-center gap-2 text-muted-foreground font-semibold w-1/3 min-w-[120px]">
                    <Briefcase className="h-3.5 w-3.5 text-muted-foreground/70" />
                    <span>Job Position</span>
                  </div>
                  <div className="font-bold text-foreground text-right">
                    {lead.position || "N/A"}
                  </div>
                </div>
              </div>
            </div>

            {/* Product Interests & Tags */}
            <div>
              <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-1.5">
                <Target className="h-3.5 w-3.5 text-primary" /> Product Interests & Captured Tags
              </h3>

              {lead.interests && lead.interests.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {lead.interests.map((interest, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold bg-muted/60 text-foreground border border-border/80 hover:bg-muted transition-colors"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                      {interest}
                    </span>
                  ))}
                </div>
              ) : (
                <div className="p-4 rounded-xl border border-dashed border-border text-center text-xs text-muted-foreground">
                  No product interests captured for this lead yet.
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: AI & NOTES */}
        {activeTab === "ai_notes" && (
          <div className="space-y-5">
            {/* AI Summary Banner */}
            {lead.keyInformation && (
              <div className="p-4 rounded-xl border border-amber-500/20 bg-amber-500/5 space-y-1.5">
                <div className="flex items-center gap-1.5 text-amber-700 dark:text-amber-400 font-bold text-xs uppercase tracking-wider">
                  <Zap className="h-4 w-4" /> AI Extracted Insights Summary
                </div>
                <p className="text-xs text-foreground leading-relaxed font-medium">
                  {lead.keyInformation}
                </p>
              </div>
            )}

            {/* Deal Value & Sales Notes */}
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-foreground mb-1.5 block">
                  Estimated Deal Value ($)
                </label>
                <Input
                  type="number"
                  placeholder="e.g. 5000"
                  value={valueInput}
                  onChange={(e) => setValueInput(e.target.value)}
                  className="text-xs"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-foreground mb-1.5 block">
                  Internal Sales Notes
                </label>
                <Textarea
                  rows={6}
                  placeholder="Record customer preferences, call summaries, requirements..."
                  value={notesInput}
                  onChange={(e) => setNotesInput(e.target.value)}
                  className="text-xs leading-relaxed"
                />
              </div>

              <div className="flex justify-end">
                <Button
                  onClick={handleSaveNotesAndValue}
                  disabled={isSavingNotes}
                  className="bg-primary hover:bg-primary/90 text-xs font-bold h-9"
                >
                  <Save className="h-3.5 w-3.5 mr-1.5" />
                  {isSavingNotes ? "Saving..." : "Save Sales Notes"}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: CHAT TRANSCRIPT */}
        {activeTab === "chat" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                <MessageSquare className="h-3.5 w-3.5 text-primary" /> Conversation Log
              </h3>
              {lead.conversation?.id && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => (window.location.href = `/dashboard/conversations?id=${lead.conversation?.id}`)}
                  className="text-xs border-border text-foreground hover:bg-muted h-7 px-2 font-semibold"
                >
                  Full Chat <ExternalLink className="h-3 w-3 ml-1" />
                </Button>
              )}
            </div>

              <div className="max-h-[400px] overflow-y-auto border border-border rounded-sm bg-card custom-scrollbar">
                <SlackMessageThread
                  messages={conversationMessages.map((msg): SlackChatMessage => {
                    const isUser = msg.sender === "USER";
                    return {
                      id: msg.id,
                      content: msg.content,
                      createdAt: msg.createdAt,
                      role: isUser ? "visitor" : "bot",
                      author: isUser ? lead.name || "Customer" : lead.chatbot?.name || "AI Assistant",
                    };
                  })}
                  empty={
                    <div className="p-8 text-center">
                      <Bot className="h-8 w-8 text-muted-foreground/30 mx-auto mb-2" />
                      <p className="text-xs text-muted-foreground font-medium">No chat transcript recorded for this lead.</p>
                    </div>
                  }
                />
              </div>
          </div>
        )}

        {/* TAB 4: TIMELINE */}
        {activeTab === "timeline" && (
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5 mb-4">
              <Activity className="h-3.5 w-3.5 text-primary" /> Lead Activity Timeline
            </h3>

            <div className="relative pl-6 space-y-5 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-border/60">
              <div className="relative">
                <span className="absolute -left-6 top-0.5 h-4 w-4 rounded-full bg-blue-500 text-white flex items-center justify-center text-[9px] font-bold">
                  ✓
                </span>
                <div className="bg-card p-3 rounded-xl border border-border shadow-2xs">
                  <div className="font-bold text-xs text-foreground">Lead Captured</div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Lead profile created via {lead.source || "Chatbot"} ({lead.chatbot?.name || "Default Bot"})
                  </p>
                  <span className="text-[10px] text-muted-foreground/80 mt-1 block font-medium">
                    {new Date(lead.createdAt).toLocaleString()}
                  </span>
                </div>
              </div>

              {lead.updatedAt && lead.updatedAt !== lead.createdAt && (
                <div className="relative">
                  <span className="absolute -left-6 top-0.5 h-4 w-4 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[9px] font-bold">
                    ✓
                  </span>
                  <div className="bg-card p-3 rounded-xl border border-border shadow-2xs">
                    <div className="font-bold text-xs text-foreground">Lead Record Updated</div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Lead details, notes, or deal status updated.
                    </p>
                    <span className="text-[10px] text-muted-foreground/80 mt-1 block font-medium">
                      {new Date(lead.updatedAt).toLocaleString()}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
