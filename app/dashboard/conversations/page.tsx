"use client";

import { useEffect, useState, useRef } from "react";
import DashboardLayout from "@/components/dashboard-layout";
import { PremiumProtection } from "@/components/route-protection";
import { useRequireSubscription } from "@/components/subscription-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDateTime } from "@/lib/utils";
import { 
  MessageCircle, User, Send, Bot, UserCircle, RefreshCw, Zap, ZapOff, 
  MessageSquare, Search, Filter, X, Paperclip, Star, Clock, 
  AlertCircle, CheckCircle2, Archive, ChevronRight, SlidersHorizontal,
  CircleDot, History as HistoryIcon, Inbox
} from "lucide-react";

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
  const [showRightPanel, setShowRightPanel] = useState(false);
  const [activeTab, setActiveTab] = useState<"live" | "history">("live");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { guardAction } = useRequireSubscription();

  const quickReplyTemplates = [
    { cat: "Greeting", texts: ["Hello! How can I help you?", "Welcome!"] },
    { cat: "Support", texts: ["I understand your question, working on a solution.", "I'm here to help you."] },
    { cat: "Closing", texts: ["I'm glad I could help! Is there anything else you need?", "Have a great day!"] },
  ];

  useEffect(() => {
    // AbortController for cleanup
    const abortController = new AbortController();
    let interval: NodeJS.Timeout | null = null;

    // Initial fetch
    fetchConversations();

    // Page Visibility API - only poll when page is visible
    const handleVisibilityChange = () => {
      if (document.hidden) {
        // Clear interval when page is hidden
        if (interval) {
          clearInterval(interval);
          interval = null;
        }
      } else {
        // When page becomes visible, check immediately and start interval
        fetchConversations();
        if (!interval) {
          interval = setInterval(() => {
            if (!document.hidden) {
              fetchConversations();
            }
          }, 10000); // 3 saniye yerine 10 saniye
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Poll every 10 seconds (reduced from 3 for better performance)
    interval = setInterval(() => {
      if (!document.hidden) {
        fetchConversations();
      }
    }, 10000);

    return () => {
      if (interval) clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      abortController.abort();
    };
  }, []);

  useEffect(() => {
    applyFilters();
  }, [conversations, searchQuery, statusFilter, priorityFilter, websiteFilter, activeTab]);

  useEffect(() => {
    if (selectedConversation) {
      // AbortController for cleanup
      const abortController = new AbortController();
      let interval: NodeJS.Timeout | null = null;

      // Initial fetch
      fetchMessages(selectedConversation.id);
      setAiEnabled(selectedConversation.aiEnabled !== false);

      // Page Visibility API - only poll when page is visible
      const handleVisibilityChange = () => {
        if (document.hidden) {
          // Clear interval when page is hidden
          if (interval) {
            clearInterval(interval);
            interval = null;
          }
        } else {
          // When page becomes visible, check immediately and start interval
          fetchMessages(selectedConversation.id);
          if (!interval) {
            interval = setInterval(() => {
              if (!document.hidden) {
                fetchMessages(selectedConversation.id);
              }
            }, 5000); // 2 saniye yerine 5 saniye
          }
        }
      };

      document.addEventListener('visibilitychange', handleVisibilityChange);

      // Poll every 5 seconds (reduced from 2 for better performance)
      interval = setInterval(() => {
        if (!document.hidden) {
          fetchMessages(selectedConversation.id);
        }
      }, 5000);

      return () => {
        if (interval) clearInterval(interval);
        document.removeEventListener('visibilitychange', handleVisibilityChange);
        abortController.abort();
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
      
      // Extract unique websites
      const uniqueWebsites = [...new Set(
        convs
          .map((c: any) => c.chatbot?.websiteUrl)
          .filter((url: string | null) => url != null)
      )] as string[];
      setWebsites(uniqueWebsites);
      
      // Live Chats: OPEN ve IN_PROGRESS
      const live = convs.filter((c: any) => 
        c.status === 'OPEN' || c.status === 'IN_PROGRESS' || c.status === 'WAITING_CUSTOMER'
      );
      setLiveConversations(live);
      
      // History: RESOLVED ve CLOSED
      const history = convs.filter((c: any) => 
        c.status === 'RESOLVED' || c.status === 'CLOSED'
      );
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
      filtered = filtered.filter(conv => {
        const nameMatch = conv.visitorName?.toLowerCase().includes(query);
        const emailMatch = conv.visitorEmail?.toLowerCase().includes(query);
        const chatbotMatch = conv.chatbot?.name?.toLowerCase().includes(query);
        return nameMatch || emailMatch || chatbotMatch;
      });
    }

    if (statusFilter !== "all") {
      filtered = filtered.filter(conv => conv.status === statusFilter);
    }

    if (priorityFilter !== "all") {
      filtered = filtered.filter(conv => conv.priority === priorityFilter);
    }

    if (websiteFilter !== "all") {
      filtered = filtered.filter(conv => conv.chatbot?.websiteUrl === websiteFilter);
    }

    setFilteredConversations(filtered);
  };

  const fetchMessages = async (conversationId: string) => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        setMessages([]);
        return;
      }

      const res = await fetch(`/api/conversations/${conversationId}/messages`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        setMessages([]);
        return;
      }

      const data = await res.json();
      // Handle new response format (data.messages) or old format (data as array)
      const messages = data.messages || data;
      setMessages(Array.isArray(messages) ? messages : []);
    } catch (error) {
      console.error("Messages fetch error:", error);
      setMessages([]);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();

    await guardAction(async () => {
    
    if (!messageInput.trim() && !selectedFile) return;
    if (!selectedConversation) {
      alert("Please select a conversation");
      return;
    }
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
      let fileType = null;
      let fileSize = null;
      
      if (fileToSend) {
        const formData = new FormData();
        formData.append('file', fileToSend);
        formData.append('chatbotId', selectedConversation.chatbotId);
        
        const uploadRes = await fetch('/api/upload', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        });
        
        if (!uploadRes.ok) throw new Error('File upload failed');
        
        const uploadData = await uploadRes.json();
        fileUrl = uploadData.url;
        fileName = uploadData.filename;
        fileType = uploadData.type;
        fileSize = uploadData.size;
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
          fileType,
          fileSize,
        }),
      });

      if (res.ok) {
        await fetchMessages(selectedConversation.id);
        fetchConversations();
        setTimeout(scrollToBottom, 100);
      } else {
        const errorData = await res.json();
        alert(`Failed to send message: ${errorData.error || "Unknown error"}`);
        setMessageInput(messageToSend);
        setSelectedFile(fileToSend);
      }
    } catch (error) {
      alert("Failed to send message.");
      setMessageInput(messageToSend);
      setSelectedFile(fileToSend);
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
        setConversations(conversations.map(conv => 
          conv.id === selectedConversation.id ? updatedData : conv
        ));
        // Refresh to update tabs
        fetchConversations();
      }
    } catch (error) {
      console.error("Update error:", error);
    }
  };

  const handleToggleAI = async (enabled: boolean) => {
    if (!selectedConversation) return;

    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`/api/conversations/${selectedConversation.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ aiEnabled: enabled }),
      });

      if (res.ok) {
        setAiEnabled(enabled);
        setSelectedConversation({ ...selectedConversation, aiEnabled: enabled });
        setConversations(conversations.map(conv => 
          conv.id === selectedConversation.id ? { ...conv, aiEnabled: enabled } : conv
        ));
      }
    } catch (error) {
      console.error("Toggle AI error:", error);
    }
  };

  const handleCloseConversation = async () => {
    if (!selectedConversation) return;
    if (!confirm("Are you sure you want to close this conversation?")) return;
    
    await updateConversationField('status', 'CLOSED');
  };

  const handleResolveConversation = async () => {
    if (!selectedConversation) return;
    await updateConversationField('status', 'RESOLVED');
  };

  const getTimeSinceLastMessage = (conv: any) => {
    if (!conv.messages || conv.messages.length === 0) return null;
    const lastMessage = conv.messages[conv.messages.length - 1];
    const lastMessageTime = new Date(lastMessage.createdAt);
    const now = new Date();
    const diffMs = now.getTime() - lastMessageTime.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);
    
    if (diffDays > 0) return `${diffDays} days ago`;
    if (diffHours > 0) return `${diffHours} hours ago`;
    if (diffMins > 0) return `${diffMins} mins ago`;
    return 'Just now';
  };

  const isUserOnline = (conv: any) => {
    // First check lastSeenAt (updated by heartbeat)
    if (conv.lastSeenAt) {
      const lastSeen = new Date(conv.lastSeenAt);
      const now = new Date();
      const diffMins = (now.getTime() - lastSeen.getTime()) / (1000 * 60);
      // Online if seen within 2 minutes (heartbeat sent every 30 seconds)
      // 2 minutes = 120 seconds, using 3 minutes (180 seconds) as safety margin
      return diffMins < 3;
    }
    
    // Fallback: Check last activity (conversation update time)
    // If lastSeenAt doesn't exist, use legacy system: updatedAt
    const updatedAt = new Date(conv.updatedAt);
    const now = new Date();
    const diffMins = (now.getTime() - updatedAt.getTime()) / (1000 * 60);
    
    // Online if activity within 2 minutes
    // BUT only when status is OPEN/IN_PROGRESS
    return diffMins < 2 && 
           (conv.status === 'OPEN' || conv.status === 'IN_PROGRESS' || conv.status === 'WAITING_CUSTOMER');
  };

  const getMinutesSinceLastActivity = (conv: any) => {
    if (!conv.messages || conv.messages.length === 0) return Infinity;
    const lastMessage = conv.messages[conv.messages.length - 1];
    const lastMessageTime = new Date(lastMessage.createdAt);
    const now = new Date();
    return (now.getTime() - lastMessageTime.getTime()) / (1000 * 60);
  };

  const shouldAutoClose = (conv: any) => {
    if (!conv.messages || conv.messages.length === 0) return false;
    const lastMessage = conv.messages[conv.messages.length - 1];
    const lastMessageTime = new Date(lastMessage.createdAt);
    const now = new Date();
    const diffHours = (now.getTime() - lastMessageTime.getTime()) / (1000 * 60 * 60);
    
    // Can be auto-closed if no response for more than 24 hours
    return diffHours > 24 && conv.status !== 'CLOSED' && conv.status !== 'RESOLVED';
  };

  const shouldAutoCloseInactive = (conv: any) => {
    if (!conv.messages || conv.messages.length === 0) return false;
    const minutesSinceLastActivity = getMinutesSinceLastActivity(conv);
    
    // Auto-close if no activity for more than 30 minutes and is live chat
    return minutesSinceLastActivity > 30 && 
           (conv.status === 'OPEN' || conv.status === 'IN_PROGRESS' || conv.status === 'WAITING_CUSTOMER');
  };

  // Auto-close process
  useEffect(() => {
    const autoCloseInterval = setInterval(() => {
      const conversationsToClose = conversations.filter(shouldAutoCloseInactive);
      
      conversationsToClose.forEach(async (conv) => {
        try {
          const token = localStorage.getItem("token");
          await fetch(`/api/conversations/${conv.id}`, {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ 
              status: 'CLOSED',
              notes: 'Auto-closed - 30 minutes of inactivity'
            }),
          });
        } catch (error) {
          console.error("Auto-close error:", error);
        }
      });

      if (conversationsToClose.length > 0) {
        fetchConversations();
      }
    }, 60000); // Her dakika kontrol et

    return () => clearInterval(autoCloseInterval);
  }, [conversations]);

  if (loading) {
  return (
    <PremiumProtection>
      <DashboardLayout>
          <div className="flex items-center justify-center py-20">
            <div className="text-center space-y-3">
              <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-md animate-spin mx-auto" />
              <p className="text-muted-foreground">Loading...</p>
          </div>
        </div>
        </DashboardLayout>
      </PremiumProtection>
    );
  }

  return (
    <PremiumProtection>
      <DashboardLayout
        title="Conversations"
      >
        <div className="flex flex-col gap-2 sm:gap-3 flex-1 min-h-0">
          {/* Compact Header */}
          <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0 flex-wrap sm:flex-nowrap">
            
            {/* Search */}
            <div className="relative w-full sm:w-48 md:w-64 order-last sm:order-none">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3 w-3 sm:h-3.5 sm:w-3.5 text-muted-foreground" />
                    <Input
                placeholder="Search..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-7 sm:pl-8 h-8 text-xs sm:text-sm"
                    />
            </div>
            
            {/* Filter Toggle */}
                    <Button
              variant={showFilters ? "default" : "outline"}
              size="sm"
                      onClick={() => setShowFilters(!showFilters)}
              className="h-8 text-xs sm:text-sm"
            >
              <Filter className="h-3 w-3 sm:h-3.5 sm:w-3.5 sm:mr-1.5" />
              <span className="hidden sm:inline">Filter</span>
            </Button>
            
            <Button variant="outline" size="sm" onClick={fetchConversations} className="h-8 text-xs sm:text-sm">
              <RefreshCw className="h-3 w-3 sm:h-3.5 sm:w-3.5 sm:mr-1.5" />
              <span className="hidden sm:inline">Refresh</span>
                    </Button>
                  </div>

          {/* Filters */}
                  {showFilters && (
            <div className="flex-shrink-0 border-b border-gray-200 pb-3">
              <div className="flex gap-2">
                        <select
                          value={websiteFilter}
                          onChange={(e) => setWebsiteFilter(e.target.value)}
                  className="h-8 rounded-md border px-2 text-xs flex-1"
                >
                  <option value="all">All Websites</option>
                  {websites.map((website) => (
                    <option key={website} value={website}>
                      {new URL(website).hostname}
                    </option>
                  ))}
                        </select>

                        <select
                          value={statusFilter}
                          onChange={(e) => setStatusFilter(e.target.value)}
                  className="h-8 rounded-md border px-2 text-xs flex-1"
                >
                  <option value="all">All Statuses</option>
                  <option value="OPEN">Open</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="WAITING_CUSTOMER">Waiting Customer</option>
                  <option value="RESOLVED">Resolved</option>
                  <option value="CLOSED">Closed</option>
                        </select>

                        <select
                          value={priorityFilter}
                          onChange={(e) => setPriorityFilter(e.target.value)}
                  className="h-8 rounded-md border px-2 text-xs flex-1"
                >
                  <option value="all">All Priorities</option>
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                  <option value="URGENT">Urgent</option>
                        </select>
                
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSearchQuery("");
                            setWebsiteFilter("all");
                            setStatusFilter("all");
                            setPriorityFilter("all");
                          }}
                  className="h-8"
                        >
                  <X className="h-3.5 w-3.5 mr-1" />
                  Clear
                        </Button>
                      </div>
            </div>
          )}

          {/* Main Layout - Responsive Master-Detail */}
          <div className="flex min-h-0 flex-1 gap-3 border-t border-brand-blue/10 pt-4">
            {/* Conversations Sidebar with Tabs - Hide on mobile if conversation is selected */}
            <div className={`${selectedConversation ? 'hidden md:flex' : 'flex'} w-full md:w-72 flex-col`}>
              <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "live" | "history")} className="h-full flex flex-col">
                <TabsList className="w-full p-0 h-auto">
                  <TabsTrigger value="live" className="flex-1 flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors data-[state=active]:bg-brand-blue/15 data-[state=active]:text-brand-blue-dark data-[state=inactive]:text-gray-700 hover:bg-gray-100 hover:text-gray-900">
                    <CircleDot className="h-3.5 w-3.5 text-green-500" />
                    Live
                    <Badge variant="secondary" className="ml-1 text-xs">{liveConversations.length}</Badge>
                  </TabsTrigger>
                  <TabsTrigger value="history" className="flex-1 flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors data-[state=active]:bg-brand-blue/15 data-[state=active]:text-brand-blue-dark data-[state=inactive]:text-gray-700 hover:bg-gray-100 hover:text-gray-900">
                    <HistoryIcon className="h-3.5 w-3.5" />
                    History
                    <Badge variant="secondary" className="ml-1 text-xs">{historyConversations.length}</Badge>
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="live" className="flex-1 overflow-y-auto mt-2 divide-y divide-gray-200 border-t border-gray-200">
                  {filteredConversations.length === 0 ? (
                    <div className="py-10 text-center">
                      <Inbox className="h-12 w-12 mx-auto mb-3 text-muted-foreground" />
                      <p className="text-sm text-muted-foreground font-medium">No active conversations</p>
                      <p className="text-xs text-muted-foreground mt-1">New customer messages will appear here</p>
                </div>
              ) : (
                    filteredConversations.map((conv) => {
                      const online = isUserOnline(conv);
                      const willAutoClose = shouldAutoCloseInactive(conv);
                      
                      return (
                  <div
                    key={conv.id}
                        className={`py-3 cursor-pointer transition-colors relative ${
                      selectedConversation?.id === conv.id
                            ? "bg-primary/5"
                            : "hover:bg-muted/40"
                    }`}
                    onClick={() => setSelectedConversation(conv)}
                  >
                        {/* Online/Offline indicator */}
                        <div className="absolute top-2 right-2 flex items-center gap-1">
                          {online ? (
                            <>
                              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                              <span className="text-xs text-green-600 dark:text-green-400 font-medium">Online</span>
                            </>
                          ) : (
                            <>
                              <div className="w-2 h-2 rounded-full bg-gray-400" />
                              <span className="text-xs text-muted-foreground">Offline</span>
                            </>
                          )}
                        </div>
                        
                        <div className="flex gap-3">
                          <div className="relative">
                            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                              <User className="h-5 w-5 text-primary" />
                            </div>
                            {/* Online badge on avatar */}
                            {online && (
                              <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 rounded-md border-2 border-background" />
                            )}
                      </div>
                      <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <p className="font-semibold text-sm truncate">
                                {conv.visitorName || "Anonymous"}
                          </p>
                          {conv.aiEnabled === false && (
                                <ZapOff className="h-3 w-3 text-muted-foreground" />
                              )}
                            </div>
                            {conv.visitorEmail && (
                              <p className="text-xs text-muted-foreground truncate mb-1">
                                {conv.visitorEmail}
                              </p>
                            )}
                            {conv.chatbot?.websiteUrl && (
                              <p className="text-xs text-muted-foreground/70 truncate mb-1">
                                🌐 {new URL(conv.chatbot.websiteUrl).hostname}
                              </p>
                            )}
                            <div className="flex items-center gap-2 flex-wrap mb-1">
                              {conv.status === 'OPEN' && (
                                <Badge variant="default" className="text-xs">
                                  <CircleDot className="h-2 w-2 mr-1" />
                                  New
                            </Badge>
                          )}
                              {conv.status === 'IN_PROGRESS' && (
                                <Badge variant="secondary" className="text-xs">
                                  <Clock className="h-2 w-2 mr-1" />
                                  In Progress
                                </Badge>
                              )}
                              {conv.status === 'WAITING_CUSTOMER' && (
                                <Badge variant="outline" className="text-xs">
                                  Waiting Customer
                                </Badge>
                              )}
                          {conv.priority && (
                            <Badge 
                                  variant={conv.priority === 'URGENT' || conv.priority === 'HIGH' ? 'destructive' : 'secondary'}
                                  className="text-xs"
                            >
                                  {conv.priority === 'URGENT' && '🔥 Urgent'}
                                  {conv.priority === 'HIGH' && '⚠️ High'}
                                  {conv.priority === 'MEDIUM' && '📌 Medium'}
                                  {conv.priority === 'LOW' && '➖ Low'}
                            </Badge>
                          )}
                            </div>
                            
                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                              <span>{getTimeSinceLastMessage(conv)}</span>
                              <Badge variant="secondary" className="text-xs">
                                {conv._count.messages} messages
                            </Badge>
                            </div>
                            
                            {/* Auto-close warnings */}
                            {willAutoClose && (
                              <div className="mt-2 text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                                <AlertCircle className="h-3 w-3" />
                                30min inactivity - will close soon
                              </div>
                            )}
                            {shouldAutoClose(conv) && !willAutoClose && (
                              <div className="mt-2 text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1">
                                <AlertCircle className="h-3 w-3" />
                                24 hours no response - can auto-close
                            </div>
                          )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                  )}
                </TabsContent>

                <TabsContent value="history" className="flex-1 overflow-y-auto mt-2 divide-y divide-gray-200 border-t border-gray-200">
                  {filteredConversations.length === 0 ? (
                    <div className="py-10 text-center">
                      <Archive className="h-12 w-12 mx-auto mb-3 text-muted-foreground" />
                      <p className="text-sm text-muted-foreground font-medium">No history conversations</p>
                      <p className="text-xs text-muted-foreground mt-1">Closed conversations will appear here</p>
                    </div>
                  ) : (
                    filteredConversations.map((conv) => (
                      <div
                        key={conv.id}
                        className={`py-3 cursor-pointer transition-colors opacity-80 hover:opacity-100 ${
                          selectedConversation?.id === conv.id
                            ? "bg-primary/5 opacity-100"
                            : "hover:bg-muted/40"
                        }`}
                        onClick={() => setSelectedConversation(conv)}
                      >
                        <div className="flex gap-3">
                          <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center shrink-0">
                            <User className="h-5 w-5 text-muted-foreground" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <p className="font-semibold text-sm truncate">
                                {conv.visitorName || "Anonymous"}
                              </p>
                        </div>
                        {conv.visitorEmail && (
                              <p className="text-xs text-muted-foreground truncate mb-1">
                            {conv.visitorEmail}
                          </p>
                        )}
                            <div className="flex items-center gap-2 flex-wrap mb-1">
                              {conv.status === 'RESOLVED' && (
                                <Badge variant="secondary" className="text-xs">
                                  <CheckCircle2 className="h-2 w-2 mr-1" />
                                  Resolved
                                </Badge>
                              )}
                              {conv.status === 'CLOSED' && (
                                <Badge variant="outline" className="text-xs">
                                  <Archive className="h-2 w-2 mr-1" />
                                  Closed
                                </Badge>
                              )}
                              {conv.rating && (
                                <div className="flex">
                                  {[...Array(conv.rating)].map((_, i) => (
                                    <Star key={i} className="h-3 w-3 text-yellow-500 fill-yellow-500" />
                            ))}
                          </div>
                        )}
                      </div>
                            
                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                              <span>{formatDateTime(conv.updatedAt || conv.createdAt)}</span>
                              <Badge variant="secondary" className="text-xs">
                                {conv._count.messages} messages
                        </Badge>
                      </div>
                    </div>
                        </div>
                  </div>
                ))
              )}
                </TabsContent>
              </Tabs>
            </div>

            {/* Messages Area - Full width on mobile, flex on desktop */}
            <div className={`${!selectedConversation ? 'hidden md:flex' : 'flex'} flex-1 flex-col min-w-0 border-l border-gray-200`}>
              {selectedConversation ? (
                <div className="h-full flex flex-col">
                  {/* Compact Header with Back Button */}
                  <div className="flex items-center justify-between p-2 sm:p-3 border-b border-gray-200 gap-2">
                    {/* Back button - Visible on mobile */}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="md:hidden h-9 w-9 flex-shrink-0 hover:bg-muted"
                      onClick={() => setSelectedConversation(null)}
                    >
                      <ChevronRight className="h-5 w-5 rotate-180" />
                    </Button>
                    
                    <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
                      <div className="relative flex-shrink-0">
                        <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-md bg-primary/10 flex items-center justify-center">
                          <User className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
                        </div>
                        {/* Online badge on avatar */}
                        {isUserOnline(selectedConversation) && (
                          <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 sm:w-3 sm:h-3 bg-green-500 rounded-md border-2 border-background animate-pulse" />
                        )}
                      </div>
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 sm:gap-2">
                          <p className="font-semibold text-sm sm:text-base truncate">{selectedConversation.visitorName || "Anonymous"}</p>
                          {isUserOnline(selectedConversation) ? (
                            <Badge variant="default" className="text-[10px] sm:text-xs bg-green-500 hover:bg-green-600">
                              <div className="w-1.5 h-1.5 rounded-full bg-white mr-1" />
                              <span className="hidden sm:inline">Online</span>
                              <span className="sm:hidden">●</span>
                              </Badge>
                          ) : (
                            <Badge variant="secondary" className="text-[10px] sm:text-xs">
                              <div className="w-1.5 h-1.5 rounded-full bg-gray-400 mr-1" />
                              <span className="hidden sm:inline">Offline</span>
                              </Badge>
                            )}
                        </div>
                        <p className="text-[10px] sm:text-xs text-muted-foreground truncate">{selectedConversation.visitorEmail}</p>
                      </div>
                            {selectedConversation.rating && (
                        <div className="hidden sm:flex">
                          {[...Array(selectedConversation.rating)].map((_, i) => (
                            <Star key={i} className="h-4 w-4 text-yellow-500 fill-yellow-500" />
                          ))}
                              </div>
                            )}
                    </div>
                    
                    <div className="flex items-center gap-1 sm:gap-2">
                      {/* Quick Actions - Icon only on mobile */}
                      {(selectedConversation.status === 'OPEN' || selectedConversation.status === 'IN_PROGRESS') && (
                        <>
                    <Button
                            variant="outline"
                      size="sm"
                            onClick={handleResolveConversation}
                            className="h-8 sm:h-9 px-2 sm:px-3"
                    >
                            <CheckCircle2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 sm:mr-2" />
                            <span className="hidden sm:inline">Resolve</span>
                    </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={handleCloseConversation}
                            className="h-8 sm:h-9 px-2 sm:px-3"
                          >
                            <Archive className="h-3.5 w-3.5 sm:h-4 sm:w-4 sm:mr-2" />
                            <span className="hidden sm:inline">Close</span>
                          </Button>
                        </>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setShowRightPanel(!showRightPanel)}
                        className="h-8 sm:h-9 px-2 sm:px-3"
                      >
                        <SlidersHorizontal className="h-3.5 w-3.5 sm:h-4 sm:w-4 sm:mr-2" />
                        <span className="hidden sm:inline">Details</span>
                      </Button>
                      </div>
                    </div>
                    
                  {/* Messages */}
                  <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
                      {messages.map((message) => (
                        <div
                          key={message.id}
                        className={`flex ${message.sender === "USER" ? "justify-end" : "justify-start"}`}
                        >
                          <div
                          className={`max-w-[70%] rounded-md px-3 py-2 ${
                              message.sender === "USER"
                                ? "bg-primary text-primary-foreground"
                                : message.sender === "BOT"
                                ? "bg-muted"
                              : "bg-green-100 dark:bg-green-950"
                            }`}
                          >
                            <div className="flex items-center gap-2 mb-1">
                            {message.sender === "USER" ? <User className="h-3 w-3" /> : 
                             message.sender === "BOT" ? <Bot className="h-3 w-3" /> : 
                             <UserCircle className="h-3 w-3" />}
                              <span className="text-xs font-semibold opacity-80">
                              {message.sender === "USER" ? "Customer" : 
                               message.sender === "BOT" ? "AI Bot" : "You"}
                              </span>
                            </div>
                            {message.content && (
                              <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                            )}
                            {message.fileUrl && (
                                <div className="mt-2">
                              {message.fileType?.startsWith('image/') ? (
                                  <img 
                                    src={message.fileUrl} 
                                    alt={message.fileName || 'Image'} 
                                  className="max-w-full rounded cursor-pointer"
                                    onClick={() => window.open(message.fileUrl, '_blank')}
                                  style={{ maxHeight: '200px' }}
                                />
                              ) : (
                                <div 
                                  className="flex items-center gap-2 p-2 bg-black/10 rounded cursor-pointer"
                                  onClick={() => window.open(message.fileUrl, '_blank')}
                                >
                                  <Paperclip className="h-4 w-4" />
                                  <span className="text-xs">{message.fileName}</span>
                                </div>
                                    )}
                                  </div>
                          )}
                          <p className="text-xs opacity-70 mt-1">{formatDateTime(message.createdAt)}</p>
                          </div>
                        </div>
                      ))}
                      <div ref={messagesEndRef} />
                    </div>

                  {/* Input - Only for Live chats */}
                  {(selectedConversation.status === 'OPEN' || 
                    selectedConversation.status === 'IN_PROGRESS' || 
                    selectedConversation.status === 'WAITING_CUSTOMER') ? (
                    <div className="border-t border-gray-200 p-3 space-y-2">
                      {/* Quick Templates */}
                      <div className="flex gap-1 overflow-x-auto">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setShowTemplates(!showTemplates)}
                          className="shrink-0"
                      >
                        <MessageSquare className="h-3 w-3 mr-1" />
                          Templates
                      </Button>
                      </div>
                      
                      {showTemplates && (
                        <div className="p-2 bg-muted rounded space-y-2 max-h-32 overflow-y-auto">
                          {quickReplyTemplates.map((cat, i) => (
                            <div key={i}>
                              <p className="text-xs font-semibold mb-1">{cat.cat}</p>
                              <div className="flex flex-wrap gap-1">
                                {cat.texts.map((text, j) => (
                                    <Button
                                    key={j}
                                      variant="secondary"
                                      size="sm"
                                    className="text-xs h-auto py-1"
                                      onClick={() => {
                                      setMessageInput(text);
                                        setShowTemplates(false);
                                      }}
                                    >
                                    {text.substring(0, 30)}...
                                    </Button>
                                  ))}
                                </div>
                              </div>
                            ))}
                        </div>
                      )}
                    
                    {selectedFile && (
                        <div className="flex items-center gap-2 p-2 bg-muted rounded">
                          <Paperclip className="h-4 w-4" />
                          <span className="text-sm flex-1">{selectedFile.name}</span>
                          <Button variant="ghost" size="sm" onClick={() => setSelectedFile(null)}>
                            <X className="h-3 w-3" />
                        </Button>
                      </div>
                    )}
                    
                      <form onSubmit={handleSendMessage} className="flex gap-2">
                      <input
                        ref={fileInputRef}
                        type="file"
                          accept="image/*,.pdf,.doc,.docx"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                            if (file && file.size <= 5 * 1024 * 1024) {
                            setSelectedFile(file);
                            } else {
                              alert('File must be smaller than 5MB');
                          }
                        }}
                      />
                      <Button
                        type="button"
                        variant="outline"
                          size="sm"
                        onClick={() => fileInputRef.current?.click()}
                      >
                          <Paperclip className="h-4 w-4" />
                      </Button>
                      <Input
                        value={messageInput}
                        onChange={(e) => setMessageInput(e.target.value)}
                          placeholder={aiEnabled ? "Message (AI will respond)" : "Your message..."}
                        disabled={sending}
                        className="flex-1"
                      />
                      <Button
                        type="submit"
                        disabled={sending || (!messageInput.trim() && !selectedFile)}
                          size="sm"
                      >
                        <Send className="h-4 w-4" />
                      </Button>
                    </form>
                      
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          {aiEnabled ? <Zap className="h-3 w-3 text-green-500" /> : <ZapOff className="h-3 w-3" />}
                          {aiEnabled ? "AI active" : "Manual"}
                        </span>
                        <Switch
                          checked={aiEnabled}
                          onCheckedChange={handleToggleAI}
                          className="scale-75"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="border-t border-gray-200 p-3 text-center">
                      <Archive className="h-6 w-6 mx-auto mb-1.5 text-muted-foreground" />
                      <p className="text-xs text-muted-foreground font-medium">Conversation closed</p>
                      <p className="text-xs text-muted-foreground opacity-70">This conversation is now in history</p>
                  </div>
                  )}
                </div>
              ) : (
                <div className="h-full flex items-center justify-center">
                  <div className="text-center">
                    <MessageCircle className="h-16 w-16 mx-auto mb-4 text-muted-foreground opacity-50" />
                    <p className="text-muted-foreground">Select a conversation</p>
                  </div>
                </div>
              )}
            </div>

            {/* Right Panel */}
            {showRightPanel && selectedConversation && (
              <div className="w-72 space-y-3 overflow-y-auto border-l border-gray-200 pl-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">Details</h3>
                  <Button variant="ghost" size="sm" onClick={() => setShowRightPanel(false)}>
                    <X className="h-4 w-4" />
                  </Button>
          </div>
                
                <div className="space-y-3">
                  <div>
                    <Label className="text-xs">Status</Label>
                    <select 
                      className="w-full mt-1 h-9 rounded-md border px-2 text-sm"
                      value={selectedConversation.status || 'OPEN'}
                      onChange={(e) => updateConversationField('status', e.target.value)}
                    >
                      <option value="OPEN">Open</option>
                      <option value="IN_PROGRESS">In Progress</option>
                      <option value="WAITING_CUSTOMER">Waiting Customer</option>
                      <option value="RESOLVED">Resolved</option>
                      <option value="CLOSED">Closed</option>
                    </select>
                  </div>
                  
                  <div>
                    <Label className="text-xs">Priority</Label>
                    <select 
                      className="w-full mt-1 h-9 rounded-md border px-2 text-sm"
                      value={selectedConversation.priority || 'MEDIUM'}
                      onChange={(e) => updateConversationField('priority', e.target.value)}
                    >
                      <option value="LOW">Low</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="HIGH">High</option>
                      <option value="URGENT">Urgent</option>
                    </select>
                  </div>
                  
                  {selectedConversation.tags && selectedConversation.tags.length > 0 && (
                    <div>
                      <Label className="text-xs mb-2 block">Tags</Label>
                      <div className="flex flex-wrap gap-1">
                        {selectedConversation.tags.map((tag: string, i: number) => (
                          <Badge key={i} variant="outline" className="text-xs">#{tag}</Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  <div className="pt-3 border-t">
                    <Label className="text-xs mb-2 block">Chatbot</Label>
                    <p className="text-sm">{selectedConversation.chatbot.name}</p>
                  </div>
                  
                  <div>
                    <Label className="text-xs mb-2 block">Created</Label>
                    <p className="text-sm">{formatDateTime(selectedConversation.createdAt)}</p>
                  </div>
                  
                  {selectedConversation.updatedAt && (
                    <div>
                      <Label className="text-xs mb-2 block">Last Updated</Label>
                      <p className="text-sm">{formatDateTime(selectedConversation.updatedAt)}</p>
                    </div>
                  )}
                  
                  {/* Auto-close info */}
                  {shouldAutoCloseInactive(selectedConversation) && (
                    <div className="p-3 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900 rounded-md">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400 mt-0.5" />
                        <div>
                          <p className="text-xs font-semibold text-red-900 dark:text-red-100">
                            No Activity - Will Auto-Close
                          </p>
                          <p className="text-xs text-red-700 dark:text-red-300 mt-1">
                            No activity for more than 30 minutes. This conversation will be automatically closed.
                          </p>
                          <div className="flex gap-2 mt-2">
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-xs"
                              onClick={handleCloseConversation}
                            >
                              Close Now
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-xs"
                              onClick={() => updateConversationField('status', 'IN_PROGRESS')}
                            >
                              Keep Active
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                  {shouldAutoClose(selectedConversation) && !shouldAutoCloseInactive(selectedConversation) && (
                    <div className="p-3 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900 rounded-md">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400 mt-0.5" />
                        <div>
                          <p className="text-xs font-semibold text-amber-900 dark:text-amber-100">
                            Long-Term Inactive
                          </p>
                          <p className="text-xs text-amber-700 dark:text-amber-300 mt-1">
                            No response for more than 24 hours. Would you like to close this conversation?
                          </p>
                          <Button
                            size="sm"
                            variant="outline"
                            className="mt-2 h-7 text-xs"
                            onClick={handleCloseConversation}
                          >
                            Close
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
      </div>
    </DashboardLayout>
    </PremiumProtection>
  );
}



