"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/dashboard-layout";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Ticket,
  Search,
  MessageSquare,
  User,
  Bot,
  Clock,
  ChevronRight,
  Filter,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { PremiumProtection } from "@/components/route-protection";

export default function GlobalChatbotTicketsPage() {
  const router = useRouter();
  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [chatbotFilter, setChatbotFilter] = useState("ALL");
  const [chatbots, setChatbots] = useState<any[]>([]);

  useEffect(() => {
    fetchTickets();
    fetchChatbots();
  }, []);

  const fetchTickets = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      if (!token) return;

      const res = await fetch("/api/chatbot-tickets", {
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

  const fetchChatbots = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;

      const res = await fetch("/api/chatbots", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setChatbots(data);
      }
    } catch (error) {
      console.error("Failed to fetch chatbots:", error);
    }
  };

  const filteredTickets = tickets.filter((ticket) => {
    const matchesSearch =
      ticket.subject?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ticket.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ticket.email?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = statusFilter === "ALL" || ticket.status === statusFilter;
    const matchesChatbot = chatbotFilter === "ALL" || ticket.chatbotId === chatbotFilter;

    return matchesSearch && matchesStatus && matchesChatbot;
  });

  const totalTickets = tickets.length;
  const openCount = tickets.filter((t) => t.status === "OPEN").length;
  const inProgressCount = tickets.filter((t) => t.status === "IN_PROGRESS").length;
  const closedCount = tickets.filter((t) => t.status === "CLOSED").length;

  return (
    <PremiumProtection>
      <DashboardLayout
        title="Chatbot Customer Tickets"
        description="View and resolve support tickets submitted by customers through your AI chatbots"
      >
        <div className="space-y-5">
          {/* Top Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
            <div className="group relative overflow-hidden rounded-xl border border-border bg-card p-4 transition-all duration-300 hover:shadow-md hover:border-primary/40">
              <div className="flex items-center justify-between mb-2 relative z-10">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Total Customer Tickets</span>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/15 text-blue-600 border border-blue-500/25 dark:bg-blue-500/25 dark:text-blue-400 dark:border-blue-500/35 shadow-2xs transition-transform duration-300 group-hover:scale-110">
                  <Ticket className="h-4.5 w-4.5" />
                </div>
              </div>
              <div className="text-2xl font-extrabold tracking-tight text-foreground relative z-10">{totalTickets}</div>
              <p className="mt-2 text-xs text-muted-foreground pt-2 border-t border-border/60 relative z-10">Across all chatbots</p>
            </div>

            <div className="group relative overflow-hidden rounded-xl border border-border bg-card p-4 transition-all duration-300 hover:shadow-md hover:border-primary/40">
              <div className="flex items-center justify-between mb-2 relative z-10">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Open Tickets</span>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 border border-amber-500/25 dark:bg-amber-500/25 dark:text-amber-400 dark:border-amber-500/35 shadow-2xs transition-transform duration-300 group-hover:scale-110">
                  <AlertCircle className="h-4.5 w-4.5" />
                </div>
              </div>
              <div className="text-2xl font-extrabold tracking-tight text-amber-600 dark:text-amber-400 relative z-10">{openCount}</div>
              <p className="mt-2 text-xs text-muted-foreground pt-2 border-t border-border/60 relative z-10">Needs response</p>
            </div>

            <div className="group relative overflow-hidden rounded-xl border border-border bg-card p-4 transition-all duration-300 hover:shadow-md hover:border-primary/40">
              <div className="flex items-center justify-between mb-2 relative z-10">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">In Progress</span>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-600 border border-indigo-500/25 dark:bg-indigo-500/25 dark:text-indigo-400 dark:border-indigo-500/35 shadow-2xs transition-transform duration-300 group-hover:scale-110">
                  <Clock className="h-4.5 w-4.5" />
                </div>
              </div>
              <div className="text-2xl font-extrabold tracking-tight text-foreground relative z-10">{inProgressCount}</div>
              <p className="mt-2 text-xs text-muted-foreground pt-2 border-t border-border/60 relative z-10">Currently investigating</p>
            </div>

            <div className="group relative overflow-hidden rounded-xl border border-border bg-card p-4 transition-all duration-300 hover:shadow-md hover:border-primary/40">
              <div className="flex items-center justify-between mb-2 relative z-10">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Resolved & Closed</span>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 border border-emerald-500/25 dark:bg-emerald-500/25 dark:text-emerald-400 dark:border-emerald-500/35 shadow-2xs transition-transform duration-300 group-hover:scale-110">
                  <CheckCircle2 className="h-4.5 w-4.5" />
                </div>
              </div>
              <div className="text-2xl font-extrabold tracking-tight text-emerald-600 dark:text-emerald-400 relative z-10">{closedCount}</div>
              <p className="mt-2 text-xs text-muted-foreground pt-2 border-t border-border/60 relative z-10">Completed tickets</p>
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-border bg-card shadow-2xs">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                placeholder="Search ticket subject, customer name, email..."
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
                <option value="ALL">All Statuses</option>
                <option value="OPEN">Open</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="CLOSED">Closed</option>
              </select>

              <select
                value={chatbotFilter}
                onChange={(e) => setChatbotFilter(e.target.value)}
                className="h-9 border border-border bg-background rounded-md px-3 py-1 text-xs font-semibold text-foreground focus:ring-1 focus:ring-primary focus:outline-none max-w-[160px] truncate"
              >
                <option value="ALL">All Chatbots</option>
                {chatbots.map((bot) => (
                  <option key={bot.id} value={bot.id}>
                    {bot.name}
                  </option>
                ))}
              </select>

              <Button variant="outline" size="sm" onClick={fetchTickets} className="h-9 text-xs font-bold shrink-0">
                <RefreshCw className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          {/* Ticket Items List */}
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 bg-card border border-border rounded-xl">
              <RefreshCw className="h-8 w-8 text-primary animate-spin mb-3" />
              <p className="text-sm font-medium text-muted-foreground">Loading tickets...</p>
            </div>
          ) : filteredTickets.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-12 border border-border rounded-xl bg-card text-center">
              <Ticket className="h-12 w-12 text-muted-foreground/30 mb-3" />
              <h3 className="text-base font-bold text-foreground">No Tickets Found</h3>
              <p className="text-xs text-muted-foreground max-w-sm mt-1">
                {tickets.length === 0
                  ? "When customers submit support requests through your chatbot, they will appear here."
                  : "No tickets match your search filters."}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredTickets.map((ticket) => (
                <div
                  key={ticket.id}
                  onClick={() => router.push(`/dashboard/chatbots/${ticket.chatbotId}/tickets/${ticket.id}`)}
                  className="group cursor-pointer rounded-xl border border-border bg-card p-4 transition-all duration-300 hover:shadow-md hover:border-primary/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-2 flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="outline" className="text-[10px] font-bold bg-primary/5 text-primary border-primary/20 flex items-center gap-1">
                        <Bot className="h-3 w-3" /> {ticket.chatbot?.name}
                      </Badge>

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

                      {ticket.priority && (
                        <Badge variant="secondary" className="text-[10px] font-semibold">
                          {ticket.priority}
                        </Badge>
                      )}
                    </div>

                    <div>
                      <h3 className="font-bold text-base text-foreground group-hover:text-primary transition-colors">
                        {ticket.subject}
                      </h3>
                      <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                        {ticket.description}
                      </p>
                    </div>

                    <div className="flex items-center gap-4 text-xs text-muted-foreground pt-1">
                      <span className="flex items-center gap-1">
                        <User className="h-3.5 w-3.5" /> {ticket.name} ({ticket.email})
                      </span>
                      <span className="flex items-center gap-1">
                        <MessageSquare className="h-3.5 w-3.5" /> {ticket._count?.messages || 0} messages
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" /> {formatDistanceToNow(new Date(ticket.createdAt), { addSuffix: true })}
                      </span>
                    </div>
                  </div>

                  <Button variant="ghost" size="sm" className="shrink-0 text-xs font-bold text-primary group-hover:bg-primary/10">
                    Open Ticket <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </DashboardLayout>
    </PremiumProtection>
  );
}
