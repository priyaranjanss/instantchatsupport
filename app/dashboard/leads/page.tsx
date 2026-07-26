"use client";

import { useState, useEffect } from "react";
import DashboardLayout from "@/components/dashboard-layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog } from "@/components/ui/dialog";
import { PremiumProtection } from "@/components/route-protection";
import { Clock, Calendar, MessageSquare, Bot, Activity, Search, Mail, Phone, Link2 as Link, DollarSign, FileText, Target, Zap, Trash2, User, Plus, Inbox, ChevronLeft } from "lucide-react";

interface Lead {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  company?: string;
  position?: string;
  status: string;
  source: string;
  value?: number;
  probability?: number;
  notes?: string;
  keyInformation?: string;
  interests: string[];
  tags: string[];
  chatbot: {
    id: string;
    name: string;
    websiteUrl?: string;
  };
  conversation?: {
    id: string;
    status: string;
    createdAt: string;
  };
  createdAt: string;
  updatedAt: string;
}

interface LeadStats {
  totalLeads: number;
  wonLeads: number;
  totalValue: number;
}

interface Chatbot {
  id: string;
  name: string;
  websiteUrl?: string;
}

export default function LeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [stats, setStats] = useState<LeadStats | null>(null);
  const [chatbots, setChatbots] = useState<Chatbot[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [chatbotFilter, setChatbotFilter] = useState<string>("ALL");
  const [conversationMessages, setConversationMessages] = useState<any[]>([]);
  const [timeFilter, setTimeFilter] = useState<string>("ALL_TIME");

  const [newLead, setNewLead] = useState({
    chatbotId: "",
    name: "",
    email: "",
    phone: "",
    company: "",
    position: "",
    notes: "",
  });

  useEffect(() => {
    fetchLeads();
    fetchStats();
    fetchChatbots();
  }, [statusFilter, searchTerm, chatbotFilter]);

  useEffect(() => {
    if (selectedLead?.conversation?.id) {
      fetchConversationMessages(selectedLead.conversation.id);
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
        setConversationMessages(messages);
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
        setStats({
          totalLeads: data.totalLeads,
          wonLeads: data.wonLeads,
          totalValue: data.totalValue,
        });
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

  const handleCreateLead = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(newLead),
      });

      if (response.ok) {
        setShowCreateDialog(false);
        setNewLead({
          chatbotId: "",
          name: "",
          email: "",
          phone: "",
          company: "",
          position: "",
          notes: "",
        });
        fetchLeads();
        fetchStats();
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
        fetchLeads();
        fetchStats();
      }
    } catch (error) {
      console.error("Failed to update lead:", error);
    }
  };

  const handleDeleteLead = async () => {
    if (!selectedLead) return;
    
    if (!confirm(`Are you sure you want to delete "${selectedLead.name}"? This action cannot be undone.`)) {
      return;
    }

    try {
      const token = localStorage.getItem("token");
      if (!token) {
        alert("Authentication required. Please login again.");
        return;
      }

      const response = await fetch(`/api/leads/${selectedLead.id}`, {
        method: "DELETE",
        headers: { 
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
      });

      const data = await response.json().catch(() => ({}));

      if (response.ok) {
        // Success - clear selection and refresh
        setSelectedLead(null);
        await fetchLeads();
        await fetchStats();
      } else {
        // Show error message
        const errorMessage = data.error || `Failed to delete lead (${response.status})`;
        alert(`Error: ${errorMessage}`);
        console.error("Delete lead error:", { status: response.status, data });
      }
    } catch (error: any) {
      console.error("Failed to delete lead:", error);
      alert(`Failed to delete lead: ${error.message || "Network error. Please try again."}`);
    }
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      NEW: "bg-blue-500 text-white",
      CONTACTED: "bg-primary text-white",
      QUALIFIED: "bg-green-500 text-white",
      NEGOTIATING: "bg-yellow-500 text-white",
      WON: "bg-emerald-500 text-white",
      LOST: "bg-red-500 text-white",
    };
    return colors[status] || "bg-gray-500 text-white";
  };

  const formatCurrency = (value?: number) => {
    if (!value) return "$0";
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
    }).format(value);
  };

  const formatDate = (date?: string) => {
    if (!date) return "Unknown";
    const d = new Date(date);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days === 0) return "Today";
    if (days === 1) return "Yesterday";
    if (days < 7) return `${days}d ago`;
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  const getAIConfidence = () => {
    const leadsWithProbability = leads.filter((l) => l.probability);
    if (leadsWithProbability.length === 0) return 0;
    const avg =
      leadsWithProbability.reduce((sum, l) => sum + (l.probability || 0), 0) /
      leadsWithProbability.length;
    return Math.round(avg);
  };

  if (loading) {
    return (
      <PremiumProtection>
        <DashboardLayout>
          <div className="flex items-center justify-center h-full">
            <div className="text-lg">Loading...</div>
          </div>
        </DashboardLayout>
      </PremiumProtection>
    );
  }

  return (
    <PremiumProtection>
      <DashboardLayout
        title="Lead Management"
        description="AI-powered lead insights"
      >
        <div className="flex min-h-0 flex-1 flex-col px-3 pb-3 sm:px-4 sm:pb-4 lg:px-5 lg:pb-5">
        <div className="flex min-h-0 flex-1 flex-col md:flex-row overflow-hidden rounded-xl border border-brand-blue/10 bg-white/90 shadow-brand">
          {/* Left Sidebar - Responsive Width */}
          <div className={`${selectedLead ? 'hidden md:flex' : 'flex'} w-full md:w-[320px] lg:w-[360px] bg-white border-r md:border-r flex-col`}>
            {/* Header */}
            <div className="p-3 sm:p-4 border-b bg-white">
              <div className="flex items-start justify-between mb-2 sm:mb-3">
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-gray-900">Lead Management</h2>
                  <p className="text-[10px] sm:text-[11px] text-blue-600 mt-0.5">AI-powered insights</p>
                </div>
                <Button
                  size="sm"
                  onClick={() => setShowCreateDialog(true)}
                  className="bg-blue-600 hover:bg-blue-700 h-8 w-8 sm:h-9 sm:w-9 p-0 rounded-lg"
                >
                  <Plus className="h-4 w-4 sm:h-5 sm:w-5" />
                </Button>
              </div>

              {/* Search */}
              <div className="relative">
                <Input
                  placeholder="Search leads..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8 sm:pl-9 h-8 sm:h-9 text-xs sm:text-sm"
                />
                <Search className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 text-gray-400 h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </div>
            </div>

            {/* Filters */}
            <div className="px-4 py-2 border-b bg-gray-50">
              <select
                className="w-full border-2 border-gray-300 rounded-lg p-1.5 text-sm font-medium mb-2"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="ALL">All Status</option>
                <option value="NEW">New</option>
                <option value="CONTACTED">Contacted</option>
                <option value="QUALIFIED">Qualified</option>
                <option value="NEGOTIATING">Negotiating</option>
                <option value="WON">Won</option>
                <option value="LOST">Lost</option>
              </select>

              <select
                className="w-full border-2 border-gray-300 rounded-lg p-1.5 text-sm font-medium mb-2"
                value={chatbotFilter}
                onChange={(e) => setChatbotFilter(e.target.value)}
              >
                <option value="ALL">All Chatbots</option>
                {chatbots.map((bot) => (
                  <option key={bot.id} value={bot.id}>
                    {bot.name}
                  </option>
                ))}
              </select>

              <select
                className="w-full border-2 border-gray-300 rounded-lg p-1.5 text-sm font-medium"
                value={timeFilter}
                onChange={(e) => setTimeFilter(e.target.value)}
              >
                <option value="ALL_TIME">All Time</option>
                <option value="TODAY">Today</option>
                <option value="THIS_WEEK">This Week</option>
                <option value="THIS_MONTH">This Month</option>
              </select>
            </div>

            {/* Leads List - Scrollable */}
            <div className="flex-1 overflow-y-auto">
              {leads.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full p-6 text-center">
                  <Inbox className="h-12 w-12 text-gray-300 mb-3" />
                  <p className="text-sm font-medium text-gray-900">No leads yet</p>
                  <p className="text-xs text-gray-500 mt-1">AI will auto-capture from chats</p>
                </div>
              ) : (
                <div>
                  {leads.map((lead) => (
                    <div
                      key={lead.id}
                      onClick={() => setSelectedLead(lead)}
                      className={`p-3 cursor-pointer transition-colors border-l-4 ${
                        selectedLead?.id === lead.id
                          ? "bg-blue-50 border-blue-600"
                          : "border-transparent hover:bg-gray-50"
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <div className="w-9 h-9 rounded-full bg-primary flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                          {lead.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-semibold text-sm text-gray-900 truncate">
                              {lead.name}
                            </span>
                            {lead.tags.includes("auto-captured") && (
                              <Badge className="text-[10px] px-1.5 py-0 bg-primary text-white">
                                AI
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-1 text-xs text-gray-600 mb-1">
                            <Mail className="h-3 w-3" />
                            <span className="truncate">{lead.email || "No email"}</span>
                          </div>
                          {lead.value && (
                            <div className="flex items-center gap-2 text-xs">
                              <span className="font-bold text-green-600">
                                {formatCurrency(lead.value)}
                              </span>
                              {lead.probability && (
                                <span className="text-gray-500">• {lead.probability}%</span>
                              )}
                            </div>
                          )}
                        </div>
                        <div className="text-[10px] text-gray-400 flex-shrink-0">
                          {formatDate(lead.createdAt)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Content - Scrollable */}
          <div className={`${!selectedLead ? 'hidden md:flex' : 'flex'} flex-1 overflow-y-auto bg-white`}>
            {selectedLead ? (
              <div className="p-3 sm:p-4 lg:p-5 w-full">
                {/* Back button mobilde */}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedLead(null)}
                  className="md:hidden mb-3 -ml-2"
                >
                  ← Back to list
                </Button>
                {/* Compact Header */}
                <div className="flex items-center gap-3 sm:gap-4 mb-3 sm:mb-4 pb-3 sm:pb-4 border-b">
                  <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-primary flex items-center justify-center text-white text-lg sm:text-xl font-bold flex-shrink-0">
                    {selectedLead.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 sm:gap-2 mb-1 flex-wrap">
                      <h1 className="text-size-section-title text-gray-900 truncate">{selectedLead.name}</h1>
                      {selectedLead.status === "NEW" && (
                        <Badge className="bg-blue-500 text-white text-xs px-2 py-0.5">NEW</Badge>
                      )}
                      {selectedLead.tags.includes("auto-captured") && (
                        <Badge className="bg-primary text-white text-xs px-2 py-0.5 flex items-center gap-1">
                          <Bot className="h-3 w-3" /> AI Captured
                        </Badge>
                      )}
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-xs sm:text-sm text-gray-600">
                      <div className="flex items-center gap-1">
                        <Mail className="h-3.5 w-3.5" />
                        <span className="truncate">{selectedLead.email || "No email"}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        <span>{formatDate(selectedLead.createdAt)}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Contact Information */}
                <div className="mb-3 sm:mb-4">
                  <h2 className="text-sm sm:text-base font-bold text-gray-900 mb-2 flex items-center gap-2">
                    <User className="h-4 w-4" /> Contact Information
                  </h2>
                  <p className="text-[10px] sm:text-xs text-gray-500 mb-2 sm:mb-3">
                    Essential lead details and contact information
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                    {/* PRIMARY CONTACT */}
                    <div className="bg-gray-50 rounded-lg p-4 border">
                      <h3 className="text-xs font-bold text-gray-500 uppercase mb-3">
                        PRIMARY CONTACT
                      </h3>
                      <div className="space-y-2">
                        <div>
                          <div className="text-[10px] text-gray-500 uppercase mb-0.5">
                            EMAIL ADDRESS
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Mail className="h-4 w-4 text-gray-500" />
                            {selectedLead.email ? (
                              <a
                                href={`mailto:${selectedLead.email}`}
                                className="text-sm text-blue-600 hover:underline"
                              >
                                {selectedLead.email}
                              </a>
                            ) : (
                              <span className="text-sm text-gray-400">Not provided</span>
                            )}
                          </div>
                        </div>
                        {selectedLead.phone && (
                          <div>
                            <div className="text-[10px] text-gray-500 uppercase mb-0.5">PHONE</div>
                            <div className="flex items-center gap-1.5">
                              <Phone className="h-4 w-4 text-gray-500" />
                              <a
                                href={`tel:${selectedLead.phone}`}
                                className="text-sm text-blue-600 hover:underline"
                              >
                                {selectedLead.phone}
                              </a>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* LEAD DETAILS */}
                    <div className="bg-gray-50 rounded-lg p-4 border">
                      <h3 className="text-xs font-bold text-gray-500 uppercase mb-3">
                        LEAD DETAILS
                      </h3>
                      <div className="space-y-2">
                        <div>
                          <div className="text-[10px] text-gray-500 uppercase mb-0.5">
                            LEAD SOURCE
                          </div>
                          <div className="flex items-center gap-1.5">
                            <MessageSquare className="h-4 w-4 text-gray-500" />
                            <span className="text-sm font-medium">CHATBOT</span>
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] text-gray-500 uppercase mb-0.5">CHATBOT</div>
                          <div className="flex items-center gap-1.5">
                            <Bot className="h-4 w-4 text-gray-500" />
                            <span className="text-sm">{selectedLead.chatbot.name}</span>
                          </div>
                        </div>
                        {selectedLead.chatbot.websiteUrl && (
                          <div>
                            <div className="text-[10px] text-gray-500 uppercase mb-0.5">WEBSITE</div>
                            <div className="flex items-center gap-1.5">
                              <Link className="h-4 w-4 text-gray-500" />
                              <a
                                href={selectedLead.chatbot.websiteUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-sm text-blue-600 hover:underline truncate"
                              >
                                {selectedLead.chatbot.websiteUrl}
                              </a>
                            </div>
                          </div>
                        )}
                        <div>
                          <div className="text-[10px] text-gray-500 uppercase mb-0.5">CREATED</div>
                          <div className="flex items-center gap-1.5">
                            <Calendar className="h-4 w-4 text-gray-500" />
                            <span className="text-sm">{formatDate(selectedLead.createdAt)}</span>
                          </div>
                        </div>
                        {selectedLead.value && (
                          <div>
                            <div className="text-[10px] text-gray-500 uppercase mb-0.5">
                              EST. VALUE
                            </div>
                            <div className="flex items-center gap-1.5">
                              <DollarSign className="h-4 w-4 text-gray-500" />
                              <span className="text-sm font-bold text-green-600">
                                {formatCurrency(selectedLead.value)}
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Additional Information */}
                <div>
                  <h2 className="text-sm sm:text-base font-bold text-gray-900 mb-2 sm:mb-3 flex items-center gap-2">
                    <FileText className="h-4 w-4" /> Additional Information
                  </h2>

                  {selectedLead.interests && selectedLead.interests.length > 0 && (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                      <div className="flex items-start gap-3">
                        <Target className="h-5 w-5 text-blue-600" />
                        <div className="flex-1">
                          <h3 className="text-xs font-bold text-blue-900 uppercase mb-2">
                            PRODUCT INTEREST
                          </h3>
                          <div className="flex flex-wrap gap-2">
                            {selectedLead.interests.map((interest, i) => (
                              <Badge key={i} className="bg-blue-600 text-white text-xs">
                                {interest}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {(selectedLead.keyInformation || selectedLead.notes) && (
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
                      <div className="flex items-start gap-3">
                        <Zap className="h-5 w-5 text-yellow-600" />
                        <div className="flex-1">
                          <h3 className="text-xs font-bold text-yellow-900 uppercase mb-2">
                            NOTES
                          </h3>
                          {selectedLead.keyInformation && (
                            <p className="text-sm text-gray-700 mb-2">
                              {selectedLead.keyInformation}
                            </p>
                          )}
                          {selectedLead.notes && (
                            <p className="text-sm text-gray-700">{selectedLead.notes}</p>
                          )}
                          {selectedLead.probability && (
                            <p className="text-sm text-gray-700 mt-2">
                              Confidence: <span className="font-semibold">{selectedLead.probability}%</span>
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Lead Timeline & Activity */}
                  <div className="mb-3 sm:mb-4">
                    <h2 className="text-sm sm:text-base font-bold text-gray-900 mb-2 flex items-center gap-2">
                      <Activity className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> Timeline & Activity
                    </h2>
                    <div className="space-y-2">
                      {/* Created */}
                      <div className="flex items-start gap-3 p-2.5 bg-gray-50 rounded-lg">
                        <Calendar className="h-4 w-4 text-gray-500 mt-0.5" />
                        <div className="flex-1">
                          <p className="text-xs font-medium text-gray-900">Lead Created</p>
                          <p className="text-xs text-gray-500">
                            {new Date(selectedLead.createdAt).toLocaleString()}
                          </p>
                        </div>
                      </div>

                      {/* Last Updated */}
                      {selectedLead.updatedAt !== selectedLead.createdAt && (
                        <div className="flex items-start gap-3 p-2.5 bg-gray-50 rounded-lg">
                          <Clock className="h-4 w-4 text-gray-500 mt-0.5" />
                          <div className="flex-1">
                            <p className="text-xs font-medium text-gray-900">Last Activity</p>
                            <p className="text-xs text-gray-500">
                              {new Date(selectedLead.updatedAt).toLocaleString()}
                            </p>
                          </div>
                        </div>
                      )}

                      {/* From Chatbot */}
                      <div className="flex items-start gap-3 p-2.5 bg-gray-50 rounded-lg">
                        <Bot className="h-4 w-4 text-gray-500 mt-0.5" />
                        <div className="flex-1">
                          <p className="text-xs font-medium text-gray-900">Source Chatbot</p>
                          <p className="text-xs text-gray-500">{selectedLead.chatbot.name}</p>
                          {selectedLead.chatbot.websiteUrl && (
                            <p className="text-xs text-blue-600">{selectedLead.chatbot.websiteUrl}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Conversation History */}
                  {selectedLead.conversation && conversationMessages.length > 0 && (
                    <div className="mb-3 sm:mb-4">
                      <h2 className="text-sm sm:text-base font-bold text-gray-900 mb-2 flex items-center gap-2">
                        <MessageSquare className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> Conversation History
                      </h2>
                      <div className="border-2 border-gray-200 rounded-lg max-h-64 overflow-y-auto p-3 space-y-2 bg-gray-50">
                        {conversationMessages.map((msg, idx) => (
                          <div
                            key={idx}
                            className={`p-2 rounded-lg text-xs ${
                              msg.sender === "USER"
                                ? "bg-blue-100 ml-4"
                                : "bg-white mr-4"
                            }`}
                          >
                            <div className="font-medium text-gray-700 mb-1">
                              <>{msg.sender === "USER" ? <><User className="h-3 w-3 inline mr-1" /> Customer</> : <><Bot className="h-3 w-3 inline mr-1" /> AI Bot</>}</>
                            </div>
                            <div className="text-gray-900">{msg.content}</div>
                            <div className="text-gray-500 text-[10px] mt-1">
                              {new Date(msg.createdAt).toLocaleTimeString()}
                            </div>
                          </div>
                        ))}
                      </div>
                      <p className="text-xs text-gray-500 mt-2">
                        {conversationMessages.length} messages total
                      </p>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3">
                    <select
                      value={selectedLead.status}
                      onChange={(e) => handleUpdateLead({ status: e.target.value })}
                      className="border-2 border-gray-300 rounded-lg p-2 sm:p-2.5 text-xs sm:text-sm font-medium"
                    >
                      <option value="NEW">New</option>
                      <option value="CONTACTED">Contacted</option>
                      <option value="QUALIFIED">Qualified</option>
                      <option value="NEGOTIATING">Negotiating</option>
                      <option value="WON">Won</option>
                      <option value="LOST">Lost</option>
                    </select>
                    <Button
                      variant="outline"
                      onClick={handleDeleteLead}
                      className="border-2 text-red-600 hover:bg-red-50 text-xs sm:text-sm"
                    >
                      <Trash2 className="h-4 w-4 mr-1" /> Delete
                    </Button>
                    {selectedLead.conversation && (
                      <Button
                        onClick={() =>
                          (window.location.href = `/dashboard/conversations?id=${selectedLead.conversation?.id}`)
                        }
                        className="bg-blue-600 hover:bg-blue-700 sm:col-span-2 text-xs sm:text-sm"
                      >
                        <MessageSquare className="h-4 w-4 mr-1" /> View Chat
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center p-8">
                <div className="flex items-center gap-2 mb-2">
                  <ChevronLeft className="h-5 w-5 text-gray-400" />
                  <h2 className="text-xl font-bold text-gray-900">Select a lead</h2>
                </div>
                <p className="text-sm text-gray-500 max-w-md">
                  Choose a lead from the list to view detailed information
                </p>
              </div>
            )}
          </div>
        </div>
        </div>

        {/* Create Dialog */}
        {showCreateDialog && (
          <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100] p-4">
              <div className="bg-white rounded-lg max-w-xl w-full max-h-[80vh] overflow-y-auto">
                <div className="p-6">
                  <h2 className="text-xl font-bold mb-4">Create New Lead</h2>
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label className="text-xs font-semibold">Name *</Label>
                        <Input
                          value={newLead.name}
                          onChange={(e) => setNewLead({ ...newLead, name: e.target.value })}
                          placeholder="John Doe"
                          className="text-sm"
                        />
                      </div>
                      <div>
                        <Label className="text-xs font-semibold">Chatbot *</Label>
                        <select
                          className="w-full border rounded-md p-2 text-sm"
                          value={newLead.chatbotId}
                          onChange={(e) => setNewLead({ ...newLead, chatbotId: e.target.value })}
                        >
                          <option value="">Select</option>
                          {chatbots.map((bot) => (
                            <option key={bot.id} value={bot.id}>
                              {bot.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label className="text-xs font-semibold">Email</Label>
                        <Input
                          type="email"
                          value={newLead.email}
                          onChange={(e) => setNewLead({ ...newLead, email: e.target.value })}
                          placeholder="john@example.com"
                          className="text-sm"
                        />
                      </div>
                      <div>
                        <Label className="text-xs font-semibold">Phone</Label>
                        <Input
                          value={newLead.phone}
                          onChange={(e) => setNewLead({ ...newLead, phone: e.target.value })}
                          placeholder="+1234567890"
                          className="text-sm"
                        />
                      </div>
                    </div>
                  </div>
                  <div className="flex justify-end gap-2 mt-6">
                    <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
                      Cancel
                    </Button>
                    <Button
                      onClick={handleCreateLead}
                      disabled={!newLead.name || !newLead.chatbotId}
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      Create
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </Dialog>
        )}
      </DashboardLayout>
    </PremiumProtection>
  );
}
