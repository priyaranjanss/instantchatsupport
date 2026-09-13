"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import SuperAdminLayout, { SuperAdminPageBody } from "@/components/super-admin-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Ticket,
  Search,
  MessageSquare,
  Clock,
  CheckCircle,
  AlertCircle,
  Send,
  User,
} from "lucide-react";

interface TicketMessage {
  id: string;
  content: string;
  userName: string | null;
  userEmail: string | null;
  isAdmin: boolean;
  createdAt: string;
}

interface TicketData {
  id: string;
  ticketId: string;
  subject: string;
  description: string;
  status: string;
  priority: string;
  category: string;
  createdAt: string;
  updatedAt: string;
  user: {
    id: string;
    email: string;
    name: string | null;
  };
  assignedTo?: {
    id: string;
    email: string;
    name: string | null;
  } | null;
  messages?: TicketMessage[];
}

export default function SuperAdminTicketsPage() {
  const router = useRouter();
  const [tickets, setTickets] = useState<TicketData[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [selectedTicket, setSelectedTicket] = useState<TicketData | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [replyMessage, setReplyMessage] = useState("");
  const [sendingReply, setSendingReply] = useState(false);
  const [stats, setStats] = useState({
    total: 0,
    open: 0,
    inProgress: 0,
    resolved: 0,
  });

  useEffect(() => {
    fetchTickets();
  }, [statusFilter, priorityFilter]);

  const fetchTickets = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      if (!token) return;

      const params = new URLSearchParams();
      if (statusFilter !== "ALL") params.append("status", statusFilter);
      if (priorityFilter !== "ALL") params.append("priority", priorityFilter);

      const res = await fetch(`/api/tickets?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        const data = await res.json();
        const list = data.tickets || data;
        const all = Array.isArray(list) ? list : [];
        setTickets(all);

        setStats({
          total: all.length,
          open: all.filter((t: any) => t.status === "OPEN").length,
          inProgress: all.filter((t: any) => t.status === "IN_PROGRESS").length,
          resolved: all.filter((t: any) => t.status === "RESOLVED").length,
        });
      }
    } catch (error) {
      console.error("Failed to fetch tickets:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (ticketId: string, newStatus: string) => {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;

      const res = await fetch(`/api/tickets/${ticketId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: newStatus }),
      });

      if (res.ok) {
        fetchTickets();
        if (selectedTicket?.id === ticketId) {
          setSelectedTicket({ ...selectedTicket, status: newStatus });
        }
      }
    } catch (error) {
      console.error("Failed to update status:", error);
    }
  };

  const handleSendReply = async () => {
    if (!selectedTicket || !replyMessage.trim()) return;

    try {
      setSendingReply(true);
      const token = localStorage.getItem("token");
      if (!token) return;

      const res = await fetch(`/api/tickets/${selectedTicket.id}/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ message: replyMessage }),
      });

      if (res.ok) {
        setReplyMessage("");
        const updatedRes = await fetch(`/api/tickets/${selectedTicket.id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (updatedRes.ok) {
          const data = await updatedRes.json();
          setSelectedTicket(data.ticket || data);
        }
        fetchTickets();
      }
    } catch (error) {
      console.error("Failed to send reply:", error);
    } finally {
      setSendingReply(false);
    }
  };

  const filteredTickets = tickets.filter(
    (t) =>
      t.subject.toLowerCase().includes(search.toLowerCase()) ||
      t.ticketId.toLowerCase().includes(search.toLowerCase()) ||
      t.user?.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <SuperAdminLayout
      title="Support Desk Tickets"
      description="Respond to user inquiries, assign tickets to support staff, and update resolution statuses."
    >
      <SuperAdminPageBody>
        <div className="space-y-4">
          {/* KPI Ribbon */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="group relative overflow-hidden rounded-sm border border-border bg-card p-4 transition-all duration-300 hover:shadow-md hover:border-primary/40">
              <div className="flex items-center justify-between mb-2 relative z-10">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Total Inquiries</span>
                <div className="flex h-9 w-9 items-center justify-center rounded-sm bg-blue-500/15 text-blue-600 border border-blue-500/25 shadow-2xs">
                  <Ticket className="h-4.5 w-4.5" />
                </div>
              </div>
              <div className="text-2xl font-extrabold tracking-tight text-foreground relative z-10">{stats.total}</div>
              <p className="mt-2 text-xs text-muted-foreground pt-2 border-t border-border/60 relative z-10">All-time helpdesk tickets</p>
            </div>

            <div className="group relative overflow-hidden rounded-sm border border-border bg-card p-4 transition-all duration-300 hover:shadow-md hover:border-primary/40">
              <div className="flex items-center justify-between mb-2 relative z-10">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Open Tickets</span>
                <div className="flex h-9 w-9 items-center justify-center rounded-sm bg-emerald-500/15 text-emerald-600 border border-emerald-500/25 shadow-2xs">
                  <AlertCircle className="h-4.5 w-4.5" />
                </div>
              </div>
              <div className="text-2xl font-extrabold tracking-tight text-emerald-600 dark:text-emerald-400 relative z-10">{stats.open}</div>
              <p className="mt-2 text-xs text-muted-foreground pt-2 border-t border-border/60 relative z-10">Awaiting admin review</p>
            </div>

            <div className="group relative overflow-hidden rounded-sm border border-border bg-card p-4 transition-all duration-300 hover:shadow-md hover:border-primary/40">
              <div className="flex items-center justify-between mb-2 relative z-10">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">In Progress</span>
                <div className="flex h-9 w-9 items-center justify-center rounded-sm bg-amber-500/15 text-amber-600 border border-amber-500/25 shadow-2xs">
                  <Clock className="h-4.5 w-4.5" />
                </div>
              </div>
              <div className="text-2xl font-extrabold tracking-tight text-amber-600 dark:text-amber-400 relative z-10">{stats.inProgress}</div>
              <p className="mt-2 text-xs text-muted-foreground pt-2 border-t border-border/60 relative z-10">Being actively handled</p>
            </div>

            <div className="group relative overflow-hidden rounded-sm border border-border bg-card p-4 transition-all duration-300 hover:shadow-md hover:border-primary/40">
              <div className="flex items-center justify-between mb-2 relative z-10">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Resolved</span>
                <div className="flex h-9 w-9 items-center justify-center rounded-sm bg-indigo-500/15 text-indigo-600 border border-indigo-500/25 shadow-2xs">
                  <CheckCircle className="h-4.5 w-4.5" />
                </div>
              </div>
              <div className="text-2xl font-extrabold tracking-tight text-indigo-600 dark:text-indigo-400 relative z-10">{stats.resolved}</div>
              <p className="mt-2 text-xs text-muted-foreground pt-2 border-t border-border/60 relative z-10">Successfully completed</p>
            </div>
          </div>

          {/* Card Container */}
          <Card className="border-border bg-card">
            <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-3">
              <div>
                <CardTitle className="font-semibold text-foreground">Support Desk Queue ({filteredTickets.length})</CardTitle>
                <p className="mt-0.5 text-xs text-muted-foreground">Inspect and reply to customer support tickets</p>
              </div>

              {/* Filter Toolbar */}
              <div className="flex flex-col sm:flex-row items-center gap-2">
                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    placeholder="Search ticket subject..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-8 h-8 text-xs bg-muted/20"
                  />
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-full sm:w-36 h-8 text-xs bg-muted/20">
                    <SelectValue placeholder="All Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL" className="text-xs">All Statuses</SelectItem>
                    <SelectItem value="OPEN" className="text-xs">Open</SelectItem>
                    <SelectItem value="IN_PROGRESS" className="text-xs">In Progress</SelectItem>
                    <SelectItem value="RESOLVED" className="text-xs">Resolved</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>

            <CardContent className="p-0">
              {loading ? (
                <div className="py-12 text-center text-xs text-muted-foreground">Loading support tickets...</div>
              ) : filteredTickets.length === 0 ? (
                <div className="py-12 text-center text-xs text-muted-foreground">No support tickets found matching filters.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-muted/40 text-muted-foreground font-semibold border-b border-border">
                      <tr>
                        <th className="p-3">Ticket ID & Subject</th>
                        <th className="p-3">Customer</th>
                        <th className="p-3">Priority</th>
                        <th className="p-3">Status</th>
                        <th className="p-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredTickets.map((t) => (
                        <tr key={t.id} className="hover:bg-muted/40 transition-colors">
                          <td className="p-3">
                            <p className="font-semibold text-foreground">{t.subject}</p>
                            <p className="text-[11px] text-muted-foreground font-mono">{t.ticketId}</p>
                          </td>
                          <td className="p-3">
                            <p className="font-medium text-foreground">{t.user?.name || "Customer"}</p>
                            <p className="text-[11px] text-muted-foreground font-mono">{t.user?.email}</p>
                          </td>
                          <td className="p-3">
                            <Badge variant="outline" className="text-[10px] uppercase font-bold">
                              {t.priority}
                            </Badge>
                          </td>
                          <td className="p-3">
                            <Badge
                              variant="outline"
                              className={`text-[10px] font-bold uppercase ${
                                t.status === "OPEN"
                                  ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/30"
                                  : t.status === "IN_PROGRESS"
                                  ? "bg-amber-500/10 text-amber-600 border-amber-500/30"
                                  : "bg-indigo-500/10 text-indigo-600 border-indigo-500/30"
                              }`}
                            >
                              {t.status}
                            </Badge>
                          </td>
                          <td className="p-3 text-right space-x-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 px-2 text-xs"
                              onClick={() => {
                                setSelectedTicket(t);
                                setIsDetailOpen(true);
                              }}
                            >
                              <MessageSquare className="mr-1 h-3 w-3" /> Reply
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Ticket Reply Modal */}
        <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
          <DialogContent className="sm:max-w-2xl rounded-sm border border-border bg-card p-6 shadow-xl max-h-[85vh] flex flex-col">
            <DialogHeader>
              <DialogTitle className="text-base font-bold text-foreground">
                Ticket: {selectedTicket?.ticketId} — {selectedTicket?.subject}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Customer: {selectedTicket?.user?.email}
              </DialogDescription>
            </DialogHeader>

            {selectedTicket && (
              <div className="flex-1 overflow-y-auto space-y-4 py-2">
                <div className="flex items-center justify-between p-3 rounded-lg border border-border bg-muted/20">
                  <div className="space-y-0.5">
                    <p className="text-[10px] text-muted-foreground uppercase font-bold">Current Status</p>
                    <Badge variant="outline" className="text-xs font-bold">
                      {selectedTicket.status}
                    </Badge>
                  </div>
                  <Select
                    value={selectedTicket.status}
                    onValueChange={(val) => handleStatusChange(selectedTicket.id, val)}
                  >
                    <SelectTrigger className="w-36 h-8 text-xs">
                      <SelectValue placeholder="Update Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="OPEN" className="text-xs">OPEN</SelectItem>
                      <SelectItem value="IN_PROGRESS" className="text-xs">IN_PROGRESS</SelectItem>
                      <SelectItem value="RESOLVED" className="text-xs">RESOLVED</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Message Thread */}
                <div className="space-y-3 p-3 rounded-lg border border-border bg-muted/10 max-h-64 overflow-y-auto">
                  <div className="p-3 rounded-lg bg-card border border-border space-y-1">
                    <p className="text-[11px] font-bold text-primary">Original Description</p>
                    <p className="text-xs text-foreground leading-relaxed">{selectedTicket.description}</p>
                  </div>

                  {(selectedTicket.messages || []).map((msg) => (
                    <div
                      key={msg.id}
                      className={`p-3 rounded-lg border space-y-1 ${
                        msg.isAdmin
                          ? "bg-primary/5 border-primary/20 ml-4"
                          : "bg-card border-border mr-4"
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-foreground">
                          {msg.isAdmin ? "Support Agent" : msg.userName || msg.userEmail || "Customer"}
                        </span>
                        <span className="text-muted-foreground font-mono">
                          {new Date(msg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </div>
                      <p className="text-xs text-foreground leading-relaxed">{msg.content}</p>
                    </div>
                  ))}
                </div>

                <div className="space-y-2 pt-2 border-t border-border">
                  <Textarea
                    value={replyMessage}
                    onChange={(e) => setReplyMessage(e.target.value)}
                    placeholder="Write a response message to customer..."
                    className="text-xs"
                    rows={3}
                  />
                  <div className="flex justify-end">
                    <Button
                      size="sm"
                      onClick={handleSendReply}
                      disabled={sendingReply || !replyMessage.trim()}
                      className="h-8 text-xs font-medium"
                    >
                      <Send className="mr-1.5 h-3.5 w-3.5" />
                      {sendingReply ? "Sending..." : "Send Reply"}
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </SuperAdminPageBody>
    </SuperAdminLayout>
  );
}
