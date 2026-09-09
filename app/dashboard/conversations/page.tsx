"use client";

import { useEffect, useState, useRef } from "react";
import DashboardLayout from "@/components/dashboard-layout";
import { PremiumProtection } from "@/components/route-protection";
import { useRequireSubscription } from "@/components/subscription-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDateTime } from "@/lib/utils";
import {
  MessageCircle,
  User,
  Send,
  Bot,
  RefreshCw,
  Zap,
  ZapOff,
  MessageSquare,
  Search,
  Filter,
  X,
  AlertCircle,
  CheckCircle2,
  Archive,
  ChevronRight,
  CircleDot,
  History as HistoryIcon,
  Inbox,
  UserCheck,
  Building,
  Mail,
  ExternalLink,
  Save,
  Check,
} from "lucide-react";
import { SlackMessageThread, SlackChatMessage } from "@/components/chat/slack-message-thread";

export default function ConversationsPage() {
  const [conversations, setConversations] = useState<any[]>([]);
  const [filteredConversations, setFilteredConversations] = useState<any[]>([]);
  const [liveConversations, setLiveConversations] = useState<any[]>([]);
  const [historyConversations, setHistoryConversations] = useState<any[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [messageInput, setMessageInput] = useState("");
  const [sending, setSending] = useState(false);
  const [aiEnabled, setAiEnabled] = useState(true);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [websiteFilter, setWebsiteFilter] = useState<string>("all");
  const [websites, setWebsites] = useState<string[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);
  const [activeTab, setActiveTab] = useState<"live" | "history">("live");

  // Right customer drawer state
  const [notesInput, setNotesInput] = useState("");
  const [isSavingNotes, setIsSavingNotes] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { guardAction } = useRequireSubscription();

  const quickReplyTemplates = [
    { cat: "Greeting", texts: ["Hello! How can I help you today?", "Welcome! How may I assist you?"] },
    { cat: "Support", texts: ["I understand your inquiry, checking details now.", "Our team is processing your request."] },
    { cat: "Closing", texts: ["Glad I could assist! Let us know if you need anything else.", "Have a wonderful day!"] },
  ];

  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    fetchConversations();

    const handleVisibilityChange = () => {
      if (document.hidden) {
        if (interval) clearInterval(interval);
      } else {
        fetchConversations();
        interval = setInterval(fetchConversations, 10000);
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    interval = setInterval(fetchConversations, 10000);

    return () => {
      if (interval) clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  useEffect(() => {
    applyFilters();
  }, [conversations, searchQuery, statusFilter, priorityFilter, websiteFilter, activeTab]);

  useEffect(() => {
    if (selectedConversation) {
      let interval: NodeJS.Timeout | null = null;
      fetchMessages(selectedConversation.id);
      setAiEnabled(selectedConversation.aiEnabled !== false);
      setNotesInput(selectedConversation.notes || "");

      const handleVisibilityChange = () => {
        if (document.hidden) {
          if (interval) clearInterval(interval);
        } else {
          fetchMessages(selectedConversation.id);
          interval = setInterval(() => fetchMessages(selectedConversation.id), 5000);
        }
      };

      document.addEventListener("visibilitychange", handleVisibilityChange);
      interval = setInterval(() => fetchMessages(selectedConversation.id), 5000);

      return () => {
        if (interval) clearInterval(interval);
        document.removeEventListener("visibilitychange", handleVisibilityChange);
      };
    }
  }, [selectedConversation]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const fetchConversations = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("/api/conversations", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      const convs = Array.isArray(data) ? data : [];
      setConversations(convs);

      const uniqueWebsites = [
        ...new Set(
          convs
            .map((c: any) => c.chatbot?.websiteUrl)
            .filter((url: string | null) => url != null)
        ),
      ] as string[];
      setWebsites(uniqueWebsites);

      const live = convs.filter(
        (c: any) => c.status === "OPEN" || c.status === "IN_PROGRESS" || c.status === "WAITING_CUSTOMER"
      );
      setLiveConversations(live);

      const history = convs.filter((c: any) => c.status === "RESOLVED" || c.status === "CLOSED");
      setHistoryConversations(history);
    } catch (error) {
      console.error("Conversations fetch error:", error);
      setConversations([]);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    const sourceList = activeTab === "live" ? liveConversations : historyConversations;
    let filtered = [...sourceList];

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((conv) => {
        const nameMatch = conv.visitorName?.toLowerCase().includes(query);
        const emailMatch = conv.visitorEmail?.toLowerCase().includes(query);
        const chatbotMatch = conv.chatbot?.name?.toLowerCase().includes(query);
        return nameMatch || emailMatch || chatbotMatch;
      });
    }

    if (statusFilter !== "all") {
      filtered = filtered.filter((conv) => conv.status === statusFilter);
    }

    if (priorityFilter !== "all") {
      filtered = filtered.filter((conv) => conv.priority === priorityFilter);
    }

    if (websiteFilter !== "all") {
      filtered = filtered.filter((conv) => conv.chatbot?.websiteUrl === websiteFilter);
    }

    setFilteredConversations(filtered);
  };

  const fetchMessages = async (conversationId: string) => {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;

      const res = await fetch(`/api/conversations/${conversationId}/messages`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) return;

      const data = await res.json();
      const msgs = data.messages || data;
      setMessages(Array.isArray(msgs) ? msgs : []);
    } catch (error) {
      console.error("Messages fetch error:", error);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();

    await guardAction(async () => {
      if (!messageInput.trim() && !selectedFile) return;
      if (!selectedConversation) return;
      if (sending) return;

      const messageToSend = messageInput.trim();
      const fileToSend = selectedFile;

      setMessageInput("");
      setSelectedFile(null);
      setSending(true);

      try {
        const token = localStorage.getItem("token");
        let fileUrl = null;
        let fileName = null;

        if (fileToSend) {
          const formData = new FormData();
          formData.append("file", fileToSend);
          formData.append("chatbotId", selectedConversation.chatbotId);

          const uploadRes = await fetch("/api/upload", {
            method: "POST",
            headers: { Authorization: `Bearer ${token}` },
            body: formData,
          });

          if (uploadRes.ok) {
            const uploadData = await uploadRes.json();
            fileUrl = uploadData.url;
            fileName = uploadData.filename;
          }
        }

        const res = await fetch(`/api/conversations/${selectedConversation.id}/messages`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            content: messageToSend,
            sender: "AGENT",
            fileUrl,
            fileName,
          }),
        });

        if (res.ok) {
          await fetchMessages(selectedConversation.id);
          fetchConversations();
          setTimeout(scrollToBottom, 100);
        }
      } catch (error) {
        console.error("Send error:", error);
      } finally {
        setSending(false);
      }
    });
  };

  const updateConversationField = async (field: string, value: any) => {
    if (!selectedConversation) return;

    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`/api/conversations/${selectedConversation.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ [field]: value }),
      });

      if (res.ok) {
        const updatedData = await res.json();
        setSelectedConversation(updatedData);
        fetchConversations();
      }
    } catch (error) {
      console.error("Update error:", error);
    }
  };

  const handleToggleAI = async (enabled: boolean) => {
    if (!selectedConversation) return;
    setAiEnabled(enabled);
    await updateConversationField("aiEnabled", enabled);
  };

  const handleSaveNotes = async () => {
    if (!selectedConversation) return;
    setIsSavingNotes(true);
    try {
      await updateConversationField("notes", notesInput);
    } finally {
      setIsSavingNotes(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const config: Record<string, { label: string; style: string }> = {
      OPEN: { label: "OPEN", style: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30" },
      ACTIVE: { label: "ACTIVE", style: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30" },
      IN_PROGRESS: { label: "IN PROGRESS", style: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30" },
      WAITING_CUSTOMER: { label: "WAITING", style: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30" },
      RESOLVED: { label: "RESOLVED", style: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/30" },
      CLOSED: { label: "CLOSED", style: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30" },
      UNRESOLVED: { label: "UNRESOLVED", style: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30" },
    };
    const item = config[status] || { label: status, style: "bg-muted text-muted-foreground border-border" };
    return (
      <Badge variant="outline" className={`text-[10px] font-bold px-2 py-0.5 ${item.style}`}>
        {item.label}
      </Badge>
    );
  };

  const isUserOnline = (conv: any) => {
    if (conv.lastSeenAt) {
      const lastSeen = new Date(conv.lastSeenAt);
      const now = new Date();
      return (now.getTime() - lastSeen.getTime()) / (1000 * 60) < 3;
    }
    const updatedAt = new Date(conv.updatedAt);
    const now = new Date();
    return (now.getTime() - updatedAt.getTime()) / (1000 * 60) < 2;
  };

  if (loading) {
    return (
      <PremiumProtection>
        <DashboardLayout>
          <div className="flex flex-col items-center justify-center py-20 bg-card border border-border rounded-xl">
            <RefreshCw className="h-8 w-8 text-primary animate-spin mb-3" />
            <p className="text-sm font-medium text-muted-foreground">Loading Live Chat Console...</p>
          </div>
        </DashboardLayout>
      </PremiumProtection>
    );
  }

  return (
    <PremiumProtection>
      <DashboardLayout
        title="Live Chat Console"
        description="Real-time customer conversations, AI takeover, and support Inbox"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 h-[calc(100vh-140px)] min-h-[600px] overflow-hidden">
          {/* PANE 1: CONVERSATIONS LIST SIDEBAR */}
          <div className={`${selectedConversation ? "hidden md:flex" : "flex"} md:col-span-4 lg:col-span-3 flex-col rounded-xl border border-border bg-card shadow-2xs overflow-hidden`}>
            {/* Sidebar Search & Tab Controls */}
            <div className="p-3 border-b border-border space-y-2 bg-muted/20">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  placeholder="Search visitor name or email..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 h-9 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-1 p-1 bg-muted rounded-lg text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setActiveTab("live")}
                  className={`py-1.5 px-3 rounded-md transition-all text-center ${
                    activeTab === "live"
                      ? "bg-card text-primary shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Live ({liveConversations.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("history")}
                  className={`py-1.5 px-3 rounded-md transition-all text-center ${
                    activeTab === "history"
                      ? "bg-card text-primary shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  History ({historyConversations.length})
                </button>
              </div>
            </div>

            {/* Conversation Items List */}
            <div className="flex-1 overflow-y-auto divide-y divide-border custom-scrollbar">
              {filteredConversations.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-8 text-center h-full">
                  <Inbox className="h-10 w-10 text-muted-foreground/30 mb-2" />
                  <p className="text-xs font-bold text-foreground">No conversations</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">Incoming chats will appear here.</p>
                </div>
              ) : (
                filteredConversations.map((conv) => {
                  const isSelected = selectedConversation?.id === conv.id;
                  const online = isUserOnline(conv);

                  return (
                    <div
                      key={conv.id}
                      onClick={() => setSelectedConversation(conv)}
                      className={`p-3.5 cursor-pointer transition-colors relative ${
                        isSelected ? "bg-card" : "hover:bg-muted/40"
                      }`}
                    >
                      {isSelected && (
                        <span className="absolute left-0 top-0 bottom-0 w-1 bg-primary rounded-r-xs" />
                      )}
                      <div className="flex items-start justify-between gap-2">
                        {/* Left: Avatar + Visitor Info */}
                        <div className="flex items-start gap-3 min-w-0 flex-1">
                          <div className="relative shrink-0">
                            <div className="h-9 w-9 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center border border-primary/20">
                              {conv.visitorName?.charAt(0).toUpperCase() || "?"}
                            </div>
                            {online && (
                              <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-primary border-2 border-card" />
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <h4 className="font-bold text-xs text-foreground truncate">
                              {conv.visitorName || "Anonymous"}
                            </h4>
                            <p className="text-xs text-muted-foreground truncate mt-0.5">
                              {conv.visitorEmail || conv.chatbot?.name || "Visitor chat"}
                            </p>
                          </div>
                        </div>

                        {/* Right: Badge on top, Time below */}
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <div className="flex items-center gap-1">
                            {conv.aiEnabled === false && (
                              <Badge className="text-[9px] px-1.5 py-0 bg-amber-500 text-white font-semibold">
                                Human
                              </Badge>
                            )}
                            {getStatusBadge(conv.status)}
                          </div>

                          <span className="text-[10px] text-muted-foreground whitespace-nowrap">
                            {new Date(conv.updatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* PANE 2: CENTER ACTIVE CHAT WINDOW */}
          <div className={`${!selectedConversation ? "hidden md:flex" : "flex"} md:col-span-8 lg:col-span-6 flex-col rounded-xl border border-border bg-card shadow-2xs overflow-hidden`}>
            {selectedConversation ? (
              <div className="flex flex-col h-full">
                {/* Chat Window Header */}
                <div className="p-3.5 border-b border-border bg-muted/20 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <Button variant="ghost" size="sm" onClick={() => setSelectedConversation(null)} className="md:hidden text-xs -ml-2">
                      ← Back
                    </Button>
                    <div className="h-9 w-9 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center shrink-0 border border-primary/20">
                      {selectedConversation.visitorName?.charAt(0).toUpperCase() || "?"}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-sm text-foreground truncate">
                          {selectedConversation.visitorName || "Anonymous Visitor"}
                        </h3>
                        {isUserOnline(selectedConversation) && (
                          <Badge className="bg-primary text-primary-foreground text-[9px] px-1.5 py-0">Online</Badge>
                        )}
                      </div>
                      <p className="text-[11px] text-muted-foreground truncate">
                        {selectedConversation.chatbot?.name} • {selectedConversation.visitorEmail || "No email"}
                      </p>
                    </div>
                  </div>

                  {/* AI Takeover Switch */}
                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      variant={aiEnabled ? "outline" : "default"}
                      size="sm"
                      onClick={() => handleToggleAI(!aiEnabled)}
                      className={`h-8 text-xs font-bold ${!aiEnabled ? "bg-amber-500 hover:bg-amber-600 text-white" : ""}`}
                    >
                      {aiEnabled ? <Zap className="h-3.5 w-3.5 mr-1 text-primary" /> : <ZapOff className="h-3.5 w-3.5 mr-1" />}
                      {aiEnabled ? "AI Bot On" : "Human Takeover"}
                    </Button>
                  </div>
                </div>

                {/* Messages Thread Container */}
                <div className="flex-1 overflow-y-auto bg-card custom-scrollbar">
                  <SlackMessageThread
                    messages={messages.map((msg): SlackChatMessage => {
                      const isUser = msg.sender === "USER";
                      const isAgent = msg.sender === "AGENT";
                      return {
                        id: msg.id,
                        content: msg.content,
                        createdAt: msg.createdAt,
                        role: isUser ? "visitor" : isAgent ? "agent" : "bot",
                        author: isUser
                          ? selectedConversation.visitorName || "Customer"
                          : isAgent
                            ? "Human Agent"
                            : "AI Assistant",
                        fileUrl: msg.fileUrl,
                        fileName: msg.fileName,
                      };
                    })}
                    empty={<div className="p-8 text-center text-muted-foreground text-xs">No messages exchanged yet.</div>}
                  />
                  <div ref={messagesEndRef} />
                </div>

                {/* Composer Form */}
                <form onSubmit={handleSendMessage} className="p-3 border-t border-border bg-card space-y-2">
                  <div className="flex items-center gap-2">
                    <Input
                      placeholder="Type a reply..."
                      value={messageInput}
                      onChange={(e) => setMessageInput(e.target.value)}
                      className="text-xs flex-1 h-9"
                    />
                    <Button type="submit" disabled={sending || !messageInput.trim()} className="h-9 bg-primary text-xs font-bold px-4">
                      <Send className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </form>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full p-8 text-center text-muted-foreground">
                <MessageSquare className="h-12 w-12 text-muted-foreground/30 mb-2" />
                <h3 className="text-base font-bold text-foreground">Select a conversation</h3>
                <p className="text-xs text-muted-foreground max-w-sm mt-1">
                  Choose a live chat from the left sidebar to view messages, take over from AI, or reply.
                </p>
              </div>
            )}
          </div>

          {/* PANE 3: RIGHT CUSTOMER & CRM DETAILS DRAWER */}
          <div className="hidden lg:flex lg:col-span-3 flex-col rounded-xl border border-border bg-card shadow-2xs p-4 space-y-5 overflow-y-auto custom-scrollbar">
            {selectedConversation ? (
              <>
                {/* Header Profile Summary */}
                <div className="flex items-center gap-3 pb-3 border-b border-border">
                  <div className="relative shrink-0">
                    <div className="h-10 w-10 rounded-full bg-primary/10 text-primary font-bold text-sm flex items-center justify-center border border-primary/20">
                      {selectedConversation.visitorName?.charAt(0).toUpperCase() || "?"}
                    </div>
                    {isUserOnline(selectedConversation) && (
                      <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-primary border-2 border-card" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-bold text-sm text-foreground truncate">
                      {selectedConversation.visitorName || "Anonymous Visitor"}
                    </h3>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      {getStatusBadge(selectedConversation.status)}
                      {isUserOnline(selectedConversation) ? (
                        <span className="text-[10px] text-primary font-bold flex items-center gap-1">
                          <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" /> Live Online
                        </span>
                      ) : (
                        <span className="text-[10px] text-muted-foreground">Offline</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Customer Contact Property Table */}
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5 text-primary" /> Customer Profile
                  </h4>

                  <div className="border border-border/80 rounded-xl bg-muted/20 divide-y divide-border/60 overflow-hidden text-xs">
                    {/* Visitor Name */}
                    <div className="p-2.5 flex items-center justify-between">
                      <span className="text-muted-foreground font-semibold flex items-center gap-1.5">
                        <User className="h-3 w-3 text-muted-foreground/70" /> Name
                      </span>
                      <span className="font-bold text-foreground truncate max-w-[140px]">
                        {selectedConversation.visitorName || "Anonymous"}
                      </span>
                    </div>

                    {/* Email */}
                    <div className="p-2.5 flex items-center justify-between">
                      <span className="text-muted-foreground font-semibold flex items-center gap-1.5">
                        <Mail className="h-3 w-3 text-muted-foreground/70" /> Email
                      </span>
                      {selectedConversation.visitorEmail ? (
                        <a
                          href={`mailto:${selectedConversation.visitorEmail}`}
                          className="font-bold text-primary hover:underline truncate max-w-[140px]"
                        >
                          {selectedConversation.visitorEmail}
                        </a>
                      ) : (
                        <span className="text-muted-foreground/60 italic">Not provided</span>
                      )}
                    </div>

                    {/* Chatbot Source */}
                    <div className="p-2.5 flex items-center justify-between">
                      <span className="text-muted-foreground font-semibold flex items-center gap-1.5">
                        <Bot className="h-3 w-3 text-muted-foreground/70" /> Source Bot
                      </span>
                      <span className="font-bold text-foreground truncate max-w-[140px]">
                        {selectedConversation.chatbot?.name || "Direct Chat"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Internal Support Notes */}
                <div className="space-y-2.5 pt-2 border-t border-border">
                  <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <MessageSquare className="h-3.5 w-3.5 text-primary" /> Internal Agent Notes
                  </h4>
                  <Textarea
                    rows={4}
                    placeholder="Add internal notes about customer issues, account details..."
                    value={notesInput}
                    onChange={(e) => setNotesInput(e.target.value)}
                    className="text-xs leading-relaxed resize-none focus:ring-1 focus:ring-primary"
                  />
                  <Button
                    onClick={handleSaveNotes}
                    disabled={isSavingNotes}
                    className="w-full bg-primary hover:bg-primary/90 text-xs font-bold h-8 shadow-2xs"
                  >
                    <Save className="h-3.5 w-3.5 mr-1.5" />
                    {isSavingNotes ? "Saving..." : "Save Notes"}
                  </Button>
                </div>

                {/* Quick Resolution Actions */}
                <div className="pt-3 border-t border-border space-y-2">
                  <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">
                    Quick Actions
                  </h4>

                  <Button
                    variant="outline"
                    onClick={() => updateConversationField("status", "RESOLVED")}
                    className="w-full text-xs font-bold h-9 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 border-emerald-500/30 transition-colors"
                  >
                    <CheckCircle2 className="h-4 w-4 mr-1.5" /> Mark Resolved
                  </Button>

                  <Button
                    variant="outline"
                    onClick={() => updateConversationField("status", "CLOSED")}
                    className="w-full text-xs font-bold h-9 bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 border-rose-500/30 transition-colors"
                  >
                    <Archive className="h-4 w-4 mr-1.5" /> Close Conversation
                  </Button>
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center text-xs text-muted-foreground p-4">
                <div className="h-12 w-12 rounded-2xl bg-muted/50 border border-border flex items-center justify-center mb-2">
                  <User className="h-6 w-6 text-muted-foreground/40" />
                </div>
                <h4 className="font-bold text-foreground mb-1">No Active Chat</h4>
                <p className="text-[11px] leading-relaxed">Select a conversation from the left to view customer details and support tools.</p>
              </div>
            )}
          </div>
        </div>
      </DashboardLayout>
    </PremiumProtection>
  );
}
