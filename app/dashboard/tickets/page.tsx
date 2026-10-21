"use client";

import { alertDialog } from "@/components/ui/app-dialog";

import { useState, useEffect } from "react";
import DashboardLayout from "@/components/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Ticket,
  Plus,
  MessageSquare,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  Send,
  User,
  Search,
  Filter,
  RefreshCw,
  HelpCircle,
  ChevronRight,
  UserCheck,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { PremiumProtection } from "@/components/route-protection";
import { SlackMessageThread, SlackChatMessage } from "@/components/chat/slack-message-thread";

interface TicketMessage {
  id: string;
  content: string;
  userId: string;
  userName: string | null;
  userEmail: string | null;
  isAdmin: boolean;
  fileUrl: string | null;
  fileName: string | null;
  createdAt: string;
}

interface TicketData {
  id: string;
  title: string;
  description: string;
  category: string;
  status: string;
  priority: string;
  tags: string[];
  assignedTo: {
    id: string;
    name: string | null;
    email: string;
  } | null;
  messages: TicketMessage[];
  _count: {
    messages: number;
  };
  createdAt: string;
  updatedAt: string;
  lastMessageAt: string | null;
}

export default function TicketsPage() {
  const [tickets, setTickets] = useState<TicketData[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTicket, setSelectedTicket] = useState<TicketData | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [newMessage, setNewMessage] = useState("");
  const [sendingMessage, setSendingMessage] = useState(false);

  const [newTicket, setNewTicket] = useState({
    title: "",
    description: "",
    category: "GENERAL",
    priority: "MEDIUM",
  });

  useEffect(() => {
    fetchTickets();
  }, [statusFilter]);

  const fetchTickets = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;

      const params = new URLSearchParams();
      if (statusFilter !== "all") params.append("status", statusFilter);
      if (searchQuery) params.append("search", searchQuery);

      const res = await fetch(`/api/tickets?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        const data = await res.json();
        setTickets(Array.isArray(data) ? data : []);
      }
    } catch (error) {
      console.error("Failed to fetch tickets:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchTicketDetails = async (ticketId: string) => {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;

      const res = await fetch(`/api/tickets/${ticketId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        const data = await res.json();
        setSelectedTicket(data);
      }
    } catch (error) {
      console.error("Failed to fetch ticket details:", error);
    }
  };

  const createTicket = async () => {
    if (!newTicket.title || !newTicket.description) {
      void alertDialog({ title: "Check your input", description: "Title and description are required", tone: "error" });
      return;
    }

    try {
      const token = localStorage.getItem("token");
      if (!token) return;

      const res = await fetch("/api/tickets", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(newTicket),
      });

      if (res.ok) {
        setIsCreateOpen(false);
        setNewTicket({
          title: "",
          description: "",
          category: "GENERAL",
          priority: "MEDIUM",
        });
        fetchTickets();
      } else {
        const error = await res.json();
        void alertDialog({ title: "Something went wrong", description: error.error || "Failed to create ticket", tone: "error" });
      }
    } catch (error) {
      console.error("Failed to create ticket:", error);
      void alertDialog({ title: "Something went wrong", description: "Failed to create ticket", tone: "error" });
    }
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !selectedTicket) return;

    try {
      setSendingMessage(true);
      const token = localStorage.getItem("token");
      if (!token) return;

      const res = await fetch(`/api/tickets/${selectedTicket.id}/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ content: newMessage }),
      });

      if (res.ok) {
        setNewMessage("");
        fetchTicketDetails(selectedTicket.id);
        fetchTickets();
      }
    } catch (error) {
      console.error("Failed to send message:", error);
    } finally {
      setSendingMessage(false);
    }
  };

  const closeTicket = async () => {
    if (!selectedTicket) return;

    try {
      const token = localStorage.getItem("token");
      if (!token) return;

      await fetch(`/api/tickets/${selectedTicket.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: "CLOSED" }),
      });

      fetchTickets();
      fetchTicketDetails(selectedTicket.id);
    } catch (error) {
      console.error("Failed to close ticket:", error);
    }
  };

  const openTicketDetail = (ticket: TicketData) => {
    setSelectedTicket(ticket);
    setIsDetailOpen(true);
    fetchTicketDetails(ticket.id);
  };

  const totalTickets = tickets.length;
  const openTickets = tickets.filter((t) => t.status === "OPEN").length;
  const inProgressTickets = tickets.filter((t) => t.status === "IN_PROGRESS").length;
  const closedTickets = tickets.filter((t) => t.status === "CLOSED" || t.status === "RESOLVED").length;

  return (
    <PremiumProtection>
      <DashboardLayout
        title="User Support Portal"
        description="Submit inquiry tickets and communicate directly with ICS technical support"
      >
        <div className="space-y-4">
          {/* Top Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="group relative overflow-hidden rounded-xl border border-border bg-card p-4 transition-all duration-300 hover:shadow-md hover:border-primary/40">
              <div className="flex items-center justify-between mb-2 relative z-10">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">My Support Tickets</span>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/15 text-blue-600 border border-blue-500/25 dark:bg-blue-500/25 dark:text-blue-400 dark:border-blue-500/35 shadow-2xs transition-transform duration-300 group-hover:scale-110">
                  <HelpCircle className="h-4.5 w-4.5" />
                </div>
              </div>
              <div className="text-2xl font-extrabold tracking-tight text-foreground relative z-10">{totalTickets}</div>
              <p className="mt-2 text-xs text-muted-foreground pt-2 border-t border-border/60 relative z-10">Total submitted tickets</p>
            </div>

            <div className="group relative overflow-hidden rounded-xl border border-border bg-card p-4 transition-all duration-300 hover:shadow-md hover:border-primary/40">
              <div className="flex items-center justify-between mb-2 relative z-10">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Open Tickets</span>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 border border-amber-500/25 dark:bg-amber-500/25 dark:text-amber-400 dark:border-amber-500/35 shadow-2xs transition-transform duration-300 group-hover:scale-110">
                  <AlertCircle className="h-4.5 w-4.5" />
                </div>
              </div>
              <div className="text-2xl font-extrabold tracking-tight text-amber-600 dark:text-amber-400 relative z-10">{openTickets}</div>
              <p className="mt-2 text-xs text-muted-foreground pt-2 border-t border-border/60 relative z-10">Awaiting support review</p>
            </div>

            <div className="group relative overflow-hidden rounded-xl border border-border bg-card p-4 transition-all duration-300 hover:shadow-md hover:border-primary/40">
              <div className="flex items-center justify-between mb-2 relative z-10">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">In Progress</span>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-600 border border-indigo-500/25 dark:bg-indigo-500/25 dark:text-indigo-400 dark:border-indigo-500/35 shadow-2xs transition-transform duration-300 group-hover:scale-110">
                  <Clock className="h-4.5 w-4.5" />
                </div>
              </div>
              <div className="text-2xl font-extrabold tracking-tight text-foreground relative z-10">{inProgressTickets}</div>
              <p className="mt-2 text-xs text-muted-foreground pt-2 border-t border-border/60 relative z-10">Staff investigating</p>
            </div>

            <div className="group relative overflow-hidden rounded-xl border border-border bg-card p-4 transition-all duration-300 hover:shadow-md hover:border-primary/40">
              <div className="flex items-center justify-between mb-2 relative z-10">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Resolved</span>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 border border-emerald-500/25 dark:bg-emerald-500/25 dark:text-emerald-400 dark:border-emerald-500/35 shadow-2xs transition-transform duration-300 group-hover:scale-110">
                  <CheckCircle className="h-4.5 w-4.5" />
                </div>
              </div>
              <div className="text-2xl font-extrabold tracking-tight text-emerald-600 dark:text-emerald-400 relative z-10">{closedTickets}</div>
              <p className="mt-2 text-xs text-muted-foreground pt-2 border-t border-border/60 relative z-10">Resolved inquiries</p>
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-border bg-card shadow-2xs">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                placeholder="Search ticket title or details..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-9 text-xs"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-9 border border-border bg-background rounded-md px-3 py-1 text-xs font-semibold text-foreground focus:ring-1 focus:ring-primary focus:outline-none"
              >
                <option value="all">All Statuses</option>
                <option value="OPEN">Open</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="WAITING_RESPONSE">Waiting Response</option>
                <option value="RESOLVED">Resolved</option>
                <option value="CLOSED">Closed</option>
              </select>

              <Button
                onClick={() => setIsCreateOpen(true)}
                className="h-9 bg-primary hover:bg-primary/90 text-xs font-bold shrink-0"
              >
                <Plus className="h-4 w-4 mr-1.5" />
                New Support Ticket
              </Button>
            </div>
          </div>

          {/* Ticket Card Items List */}
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 bg-card border border-border rounded-xl">
              <RefreshCw className="h-8 w-8 text-primary animate-spin mb-3" />
              <p className="text-sm font-medium text-muted-foreground">Loading support tickets...</p>
            </div>
          ) : tickets.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-12 border border-border rounded-xl bg-card text-center">
              <HelpCircle className="h-12 w-12 text-muted-foreground/30 mb-3" />
              <h3 className="text-base font-bold text-foreground">No Support Tickets</h3>
              <p className="text-xs text-muted-foreground max-w-sm mt-1 mb-4">
                Need help or found a bug? Submit a support ticket to reach our engineering team.
              </p>
              <Button onClick={() => setIsCreateOpen(true)} className="bg-primary text-xs font-bold">
                <Plus className="h-4 w-4 mr-1.5" /> Create Ticket
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {tickets.map((ticket) => (
                <div
                  key={ticket.id}
                  onClick={() => openTicketDetail(ticket)}
                  className="group cursor-pointer rounded-xl border border-border bg-card p-4 transition-all duration-300 hover:shadow-md hover:border-primary/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-2 flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge
                        variant="outline"
                        className={`text-[10px] font-bold ${
                          ticket.status === "OPEN"
                            ? "bg-amber-500/10 text-amber-600 border-amber-500/30"
                            : ticket.status === "IN_PROGRESS"
                            ? "bg-blue-500/10 text-blue-600 border-blue-500/30"
                            : "bg-emerald-500/10 text-emerald-600 border-emerald-500/30"
                        }`}
                      >
                        {ticket.status}
                      </Badge>

                      <Badge variant="outline" className="text-[10px] font-semibold bg-primary/5 text-primary border-primary/20">
                        {ticket.category}
                      </Badge>

                      <Badge variant="secondary" className="text-[10px] font-semibold">
                        Priority: {ticket.priority}
                      </Badge>
                    </div>

                    <div>
                      <h3 className="font-bold text-base text-foreground group-hover:text-primary transition-colors">
                        {ticket.title}
                      </h3>
                      <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                        {ticket.description}
                      </p>
                    </div>

                    <div className="flex items-center gap-4 text-xs text-muted-foreground pt-1">
                      {ticket.assignedTo && (
                        <span className="flex items-center gap-1">
                          <UserCheck className="h-3.5 w-3.5 text-primary" /> Staff: {ticket.assignedTo.name || ticket.assignedTo.email}
                        </span>
                      )}
                      <span className="flex items-center gap-1">
                        <MessageSquare className="h-3.5 w-3.5" /> {ticket._count?.messages || 0} messages
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" /> {formatDistanceToNow(new Date(ticket.createdAt), { addSuffix: true })}
                      </span>
                    </div>
                  </div>

                  <Button variant="ghost" size="sm" className="shrink-0 text-xs font-bold text-primary group-hover:bg-primary/10">
                    View Thread <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </div>
              ))}
            </div>
          )}

          {/* Create Ticket Modal Dialog */}
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogContent className="max-w-xl">
              <DialogHeader>
                <DialogTitle className="text-lg font-bold">New Support Ticket</DialogTitle>
                <DialogDescription className="text-xs">
                  Describe your issue or feature request. Our support engineers will respond promptly.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-3 pt-2">
                <div>
                  <Label className="text-xs font-bold mb-1 block">Title *</Label>
                  <Input
                    value={newTicket.title}
                    onChange={(e) => setNewTicket({ ...newTicket, title: e.target.value })}
                    placeholder="e.g. Chatbot widget styling issue"
                    className="text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs font-bold mb-1 block">Category</Label>
                    <select
                      value={newTicket.category}
                      onChange={(e) => setNewTicket({ ...newTicket, category: e.target.value })}
                      className="w-full border border-border bg-background rounded-md px-3 py-2 text-xs font-medium text-foreground focus:ring-1 focus:ring-primary focus:outline-none"
                    >
                      <option value="TECHNICAL">Technical Support</option>
                      <option value="BILLING">Billing & Plan</option>
                      <option value="FEATURE_REQUEST">Feature Request</option>
                      <option value="BUG_REPORT">Bug Report</option>
                      <option value="GENERAL">General</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>

                  <div>
                    <Label className="text-xs font-bold mb-1 block">Priority</Label>
                    <select
                      value={newTicket.priority}
                      onChange={(e) => setNewTicket({ ...newTicket, priority: e.target.value })}
                      className="w-full border border-border bg-background rounded-md px-3 py-2 text-xs font-medium text-foreground focus:ring-1 focus:ring-primary focus:outline-none"
                    >
                      <option value="LOW">Low</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="HIGH">High</option>
                      <option value="URGENT">Urgent</option>
                    </select>
                  </div>
                </div>

                <div>
                  <Label className="text-xs font-bold mb-1 block">Description *</Label>
                  <Textarea
                    rows={5}
                    value={newTicket.description}
                    onChange={(e) => setNewTicket({ ...newTicket, description: e.target.value })}
                    placeholder="Please explain the issue or question in detail..."
                    className="text-xs"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-border">
                  <Button variant="outline" size="sm" onClick={() => setIsCreateOpen(false)} className="text-xs">
                    Cancel
                  </Button>
                  <Button onClick={createTicket} className="bg-primary text-xs font-bold">
                    <Send className="mr-1.5 h-3.5 w-3.5" /> Submit Ticket
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          {/* Ticket Detail Thread Dialog */}
          <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
            <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="text-lg font-bold flex items-center gap-2">
                  <Ticket className="h-5 w-5 text-primary" /> {selectedTicket?.title}
                </DialogTitle>
                <DialogDescription className="text-xs">
                  Ticket thread history and support messaging
                </DialogDescription>
              </DialogHeader>

              {selectedTicket && (
                <div className="space-y-4 pt-2">
                  <div className="p-3 rounded-lg bg-muted/40 border border-border flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="font-bold">
                        {selectedTicket.status}
                      </Badge>
                      <Badge variant="outline">{selectedTicket.category}</Badge>
                    </div>

                    {selectedTicket.status !== "CLOSED" && (
                      <Button variant="outline" size="sm" onClick={closeTicket} className="text-xs text-rose-500 h-8">
                        <XCircle className="h-3.5 w-3.5 mr-1" /> Close Ticket
                      </Button>
                    )}
                  </div>

                  <div>
                    <span className="text-[10px] font-bold text-muted-foreground uppercase block mb-1">Issue Description</span>
                    <p className="text-xs p-3 rounded-lg bg-muted/20 border border-border leading-relaxed font-medium">
                      {selectedTicket.description}
                    </p>
                  </div>

                  {/* Message Thread */}
                  <div className="space-y-2">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase block">Support Conversation Thread</span>
                    <div className="max-h-80 overflow-y-auto border border-border rounded-sm bg-card custom-scrollbar">
                      <SlackMessageThread
                        messages={(selectedTicket.messages || []).map((msg: any): SlackChatMessage => ({
                          id: msg.id,
                          content: msg.content,
                          createdAt: msg.createdAt,
                          role: msg.isAdmin ? "support" : "customer",
                          author: msg.isAdmin ? "ICS Support Team" : "You",
                        }))}
                      />
                    </div>
                  </div>

                  {/* Message Composer */}
                  {selectedTicket.status !== "CLOSED" && (
                    <div className="flex gap-2">
                      <Textarea
                        placeholder="Type a response to support..."
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        rows={2}
                        className="text-xs flex-1"
                      />
                      <Button onClick={sendMessage} disabled={!newMessage.trim() || sendingMessage} className="bg-primary text-xs font-bold h-auto px-4">
                        <Send className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </DialogContent>
          </Dialog>
        </div>
      </DashboardLayout>
    </PremiumProtection>
  );
}
