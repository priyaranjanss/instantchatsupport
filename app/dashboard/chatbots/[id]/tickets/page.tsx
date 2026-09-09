"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Ticket, Search, MessageSquare, Clock, User, Filter, AlertCircle, CheckCircle2, CircleDot } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import DashboardLayout from "@/components/dashboard-layout";
import { PremiumProtection } from "@/components/route-protection";

function getStatusBadge(status: string) {
  const normalized = (status || "OPEN").toUpperCase();
  switch (normalized) {
    case "OPEN":
      return (
        <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/30 font-bold text-[10px] shrink-0">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 mr-1" />
          OPEN
        </Badge>
      );
    case "IN_PROGRESS":
      return (
        <Badge variant="outline" className="bg-amber-500/10 text-amber-600 border-amber-500/30 font-bold text-[10px] shrink-0">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-500 mr-1" />
          IN PROGRESS
        </Badge>
      );
    case "CLOSED":
      return (
        <Badge variant="outline" className="bg-muted text-muted-foreground border-border font-bold text-[10px] shrink-0">
          <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground mr-1" />
          CLOSED
        </Badge>
      );
    default:
      return (
        <Badge variant="outline" className="bg-blue-500/10 text-blue-600 border-blue-500/30 font-bold text-[10px] shrink-0">
          {normalized}
        </Badge>
      );
  }
}

function getPriorityBadge(priority: string) {
  const normalized = (priority || "MEDIUM").toUpperCase();
  switch (normalized) {
    case "URGENT":
      return <Badge variant="outline" className="bg-rose-500/10 text-rose-600 border-rose-500/30 font-bold text-[10px] shrink-0">URGENT</Badge>;
    case "HIGH":
      return <Badge variant="outline" className="bg-orange-500/10 text-orange-600 border-orange-500/30 font-bold text-[10px] shrink-0">HIGH</Badge>;
    case "MEDIUM":
      return <Badge variant="outline" className="bg-blue-500/10 text-blue-600 border-blue-500/30 font-bold text-[10px] shrink-0">MEDIUM</Badge>;
    case "LOW":
      return <Badge variant="outline" className="bg-muted text-muted-foreground border-border font-bold text-[10px] shrink-0">LOW</Badge>;
    default:
      return <Badge variant="outline" className="bg-muted text-muted-foreground border-border font-bold text-[10px] shrink-0">{normalized}</Badge>;
  }
}

export default function ChatbotTicketsPage() {
  const params = useParams();
  const router = useRouter();
  const chatbotId = params.id as string;

  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  useEffect(() => {
    fetchTickets();
  }, [chatbotId, statusFilter]);

  const fetchTickets = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      if (!token) return;

      const res = await fetch(
        `/api/chatbots/${chatbotId}/tickets?status=${statusFilter}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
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

  const filteredTickets = tickets.filter(
    (ticket) =>
      ticket.subject?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ticket.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ticket.email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const openCount = tickets.filter((t) => t.status === "OPEN").length;
  const inProgressCount = tickets.filter((t) => t.status === "IN_PROGRESS").length;
  const closedCount = tickets.filter((t) => t.status === "CLOSED").length;

  return (
    <PremiumProtection>
      <DashboardLayout
        title="Support Tickets"
        description="Review, assign, and resolve customer support inquiries submitted to this chatbot"
      >
        <div className="space-y-4">


          {/* Quick Metrics Ribbon */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl border border-border bg-card shadow-2xs space-y-1">
              <div className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                <Ticket className="h-3.5 w-3.5 text-primary" /> Total Tickets
              </div>
              <div className="text-xl font-extrabold text-foreground">{tickets.length}</div>
            </div>

            <div className="p-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 shadow-2xs space-y-1">
              <div className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                <CircleDot className="h-3.5 w-3.5 text-emerald-500" /> Open Tickets
              </div>
              <div className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400">{openCount}</div>
            </div>

            <div className="p-4 rounded-xl border border-amber-500/20 bg-amber-500/5 shadow-2xs space-y-1">
              <div className="text-[11px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-amber-500" /> In Progress
              </div>
              <div className="text-xl font-extrabold text-amber-600 dark:text-amber-400">{inProgressCount}</div>
            </div>

            <div className="p-4 rounded-xl border border-border bg-card shadow-2xs space-y-1">
              <div className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-muted-foreground" /> Closed
              </div>
              <div className="text-xl font-extrabold text-foreground">{closedCount}</div>
            </div>
          </div>

          {/* Filter Toolbar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-border bg-card shadow-2xs">
            <div className="flex items-center gap-2 flex-1 max-w-md">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  placeholder="Search by subject, customer name, email..."
                  className="pl-9 h-9 text-xs"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[150px] h-9 text-xs">
                  <SelectValue placeholder="Status Filter" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Statuses</SelectItem>
                  <SelectItem value="OPEN">Open</SelectItem>
                  <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                  <SelectItem value="CLOSED">Closed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Ticket List Cards */}
          {loading ? (
            <div className="grid gap-3">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-24 animate-pulse rounded-xl border border-border bg-card p-4" />
              ))}
            </div>
          ) : filteredTickets.length === 0 ? (
            <div className="p-12 text-center border border-border/80 rounded-xl bg-card space-y-3">
              <Ticket className="mx-auto h-10 w-10 text-muted-foreground/50" />
              <div className="text-sm font-bold text-foreground">No support tickets found</div>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                No customer support tickets match your filter criteria for this chatbot.
              </p>
            </div>
          ) : (
            <div className="grid gap-3">
              {filteredTickets.map((ticket) => (
                <div
                  key={ticket.id}
                  onClick={() => router.push(`/dashboard/chatbots/${chatbotId}/tickets/${ticket.id}`)}
                  className="group relative cursor-pointer overflow-hidden rounded-xl border border-border bg-card p-4 transition-all duration-200 hover:shadow-md hover:border-primary/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-2 flex-1 min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="text-xs font-mono font-bold text-muted-foreground bg-muted px-2 py-0.5 rounded-sm">
                        #{ticket.id.slice(-6).toUpperCase()}
                      </span>
                      <h3 className="text-sm font-bold text-foreground group-hover:text-primary transition-colors truncate">
                        {ticket.subject}
                      </h3>
                      {getStatusBadge(ticket.status)}
                      {getPriorityBadge(ticket.priority)}
                    </div>

                    <p className="line-clamp-1 text-xs text-muted-foreground leading-relaxed">
                      {ticket.description}
                    </p>

                    <div className="flex items-center gap-4 text-xs text-muted-foreground pt-1 flex-wrap">
                      <div className="flex items-center gap-1.5 font-semibold text-foreground">
                        <div className="h-5 w-5 rounded-full bg-primary/10 text-primary font-bold text-[10px] flex items-center justify-center border border-primary/20">
                          {ticket.name?.[0]?.toUpperCase() || "C"}
                        </div>
                        <span>{ticket.name}</span>
                        <span className="font-normal text-muted-foreground">({ticket.email})</span>
                      </div>

                      <div className="flex items-center gap-1">
                        <MessageSquare className="h-3.5 w-3.5 text-primary" />
                        <span>{ticket._count?.messages ?? 0} messages</span>
                      </div>

                      <div className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        <span>
                          Opened {formatDistanceToNow(new Date(ticket.createdAt), { addSuffix: true })}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </DashboardLayout>
    </PremiumProtection>
  );
}
