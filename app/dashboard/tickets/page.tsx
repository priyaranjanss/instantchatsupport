"use client";

import { alertDialog } from "@/components/ui/app-dialog";
import { useState, useEffect, useRef } from "react";
import DashboardLayout from "@/components/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import {
  EmptyState,
  Field,
  LoadingRows,
  Panel,
  SearchField,
  Segmented,
  StatusBadge,
  Toolbar,
  toTitle,
} from "@/components/console/page";
import { PriorityLabel } from "@/components/console/ticket-table";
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
  }, []);

  const openedFromUrl = useRef(false);
  useEffect(() => {
    if (loading || openedFromUrl.current) return;
    const id = new URLSearchParams(window.location.search).get("id");
    if (!id) return;
    openedFromUrl.current = true;
    setIsDetailOpen(true);
    void fetchTicketDetails(id);
  }, [loading]);

  const fetchTickets = async () => {
    try {
      const params = new URLSearchParams();
      if (searchQuery) params.append("search", searchQuery);

      const res = await fetch(`/api/tickets?${params}`, { cache: "no-store" });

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
      const res = await fetch(`/api/tickets/${ticketId}`);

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
      const res = await fetch("/api/tickets", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(newTicket),
      });

      if (res.ok) {
        const created = await res.json().catch(() => null);
        setIsCreateOpen(false);
        setNewTicket({
          title: "",
          description: "",
          category: "GENERAL",
          priority: "MEDIUM",
        });
        if (created?.id) {
          setTickets((prev) => [created, ...prev.filter((ticket) => ticket.id !== created.id)]);
        }
        await fetchTickets();
        if (created?.id) {
          setTickets((prev) => (prev.some((ticket) => ticket.id === created.id) ? prev : [created, ...prev]));
        }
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
      const res = await fetch(`/api/tickets/${selectedTicket.id}/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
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

  const setTicketStatus = async (status: "CLOSED" | "OPEN") => {
    if (!selectedTicket) return;

    try {
      await fetch(`/api/tickets/${selectedTicket.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status }),
      });

      fetchTickets();
      fetchTicketDetails(selectedTicket.id);
    } catch (error) {
      console.error("Failed to update ticket:", error);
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

  const waitingTickets = tickets.filter((t) => t.status === "WAITING_RESPONSE").length;

  const query = searchQuery.trim().toLowerCase();
  const visibleTickets = tickets.filter((t) => {
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "CLOSED" ? t.status === "CLOSED" || t.status === "RESOLVED" : t.status === statusFilter);
    const matchesQuery =
      !query || t.title.toLowerCase().includes(query) || t.description.toLowerCase().includes(query);
    return matchesStatus && matchesQuery;
  });

  return (
    <PremiumProtection>
      <DashboardLayout
        title="Help & support"
        description="Questions about your account, billing or the product. Our team replies here and by email."
        actions={<Button onClick={() => setIsCreateOpen(true)}>New ticket</Button>}
      >
        <Toolbar>
          <SearchField value={searchQuery} onChange={setSearchQuery} placeholder="Search tickets" />
          <Segmented
            label="Status"
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: "all", label: "All", count: totalTickets },
              { value: "OPEN", label: "Open", count: openTickets },
              { value: "IN_PROGRESS", label: "In progress", count: inProgressTickets },
              { value: "WAITING_RESPONSE", label: "Waiting on you", count: waitingTickets },
              { value: "CLOSED", label: "Closed", count: closedTickets },
            ]}
          />
        </Toolbar>

        <Panel flush>
          {loading ? (
            <LoadingRows rows={3} />
          ) : visibleTickets.length === 0 ? (
            <EmptyState
              title={tickets.length === 0 ? "No tickets yet" : "No tickets match"}
              description={tickets.length === 0 ? "Need a hand? Open a ticket and we'll get back to you." : "Try another search or status."}
              action={tickets.length === 0 ? <Button onClick={() => setIsCreateOpen(true)}>New ticket</Button> : undefined}
            />
          ) : (
            <Table>
              <THead>
                <tr>
                  <TH>Subject</TH>
                  <TH>Category</TH>
                  <TH>Status</TH>
                  <TH>Priority</TH>
                  <TH className="text-right">Replies</TH>
                  <TH className="text-right">Opened</TH>
                </tr>
              </THead>
              <TBody>
                {visibleTickets.map((ticket) => (
                  <TR key={ticket.id} className="cursor-pointer" onClick={() => openTicketDetail(ticket)}>
                    <TD className="max-w-[360px]">
                      <p className="truncate font-medium">{ticket.title}</p>
                      <p className="truncate text-xs text-muted-foreground">{ticket.description}</p>
                    </TD>
                    <TD className="text-muted-foreground">{toTitle(ticket.category)}</TD>
                    <TD>
                      <StatusBadge status={ticket.status} />
                    </TD>
                    <TD>
                      <PriorityLabel priority={ticket.priority} />
                    </TD>
                    <TD className="text-right tabular-nums">{ticket._count?.messages || 0}</TD>
                    <TD className="whitespace-nowrap text-right text-muted-foreground">
                      {formatDistanceToNow(new Date(ticket.createdAt), { addSuffix: true })}
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </Panel>

        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>New support ticket</DialogTitle>
              <DialogDescription>Tell us what&apos;s going on. We usually reply within one business day.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <Field label="Subject" htmlFor="t-title">
                <Input
                  id="t-title"
                  value={newTicket.title}
                  onChange={(e) => setNewTicket({ ...newTicket, title: e.target.value })}
                />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Category" htmlFor="t-category">
                  <select
                    id="t-category"
                    className="native-select"
                    value={newTicket.category}
                    onChange={(e) => setNewTicket({ ...newTicket, category: e.target.value })}
                  >
                    <option value="TECHNICAL">Technical</option>
                    <option value="BILLING">Billing &amp; plan</option>
                    <option value="FEATURE_REQUEST">Feature request</option>
                    <option value="BUG_REPORT">Bug report</option>
                    <option value="GENERAL">General</option>
                    <option value="OTHER">Other</option>
                  </select>
                </Field>
                <Field label="Priority" htmlFor="t-priority">
                  <select
                    id="t-priority"
                    className="native-select"
                    value={newTicket.priority}
                    onChange={(e) => setNewTicket({ ...newTicket, priority: e.target.value })}
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="URGENT">Urgent</option>
                  </select>
                </Field>
              </div>
              <Field label="Details" htmlFor="t-description">
                <Textarea
                  id="t-description"
                  rows={6}
                  value={newTicket.description}
                  onChange={(e) => setNewTicket({ ...newTicket, description: e.target.value })}
                />
              </Field>
            </div>
            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={() => setIsCreateOpen(false)}>
                Cancel
              </Button>
              <Button onClick={createTicket} disabled={!newTicket.title.trim() || !newTicket.description.trim()}>
                Create ticket
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
          <DialogContent className="flex max-h-[90vh] max-w-2xl flex-col">
            {selectedTicket ? (
              <>
                <DialogHeader>
                  <DialogTitle>{selectedTicket.title}</DialogTitle>
                  <DialogDescription>
                    {toTitle(selectedTicket.category)} · opened{" "}
                    {formatDistanceToNow(new Date(selectedTicket.createdAt), { addSuffix: true })}
                  </DialogDescription>
                </DialogHeader>
                <div className="flex items-center justify-between gap-2">
                  <StatusBadge status={selectedTicket.status} />
                  {selectedTicket.status === "CLOSED" || selectedTicket.status === "RESOLVED" ? (
                    <Button variant="outline" size="sm" onClick={() => setTicketStatus("OPEN")}>
                      Reopen ticket
                    </Button>
                  ) : (
                    <Button variant="outline" size="sm" onClick={() => setTicketStatus("CLOSED")}>
                      Close ticket
                    </Button>
                  )}
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto rounded-md border border-border">
                  <p className="whitespace-pre-wrap border-b border-border bg-muted/40 px-5 py-3 text-sm leading-6">
                    {selectedTicket.description}
                  </p>
                  <SlackMessageThread
                    messages={(selectedTicket.messages || []).map((msg: any): SlackChatMessage => ({
                      id: msg.id,
                      content: msg.content,
                      createdAt: msg.createdAt,
                      role: msg.isAdmin ? "support" : "customer",
                      author: msg.isAdmin ? "Support team" : "You",
                      fileUrl: msg.fileUrl,
                      fileName: msg.fileName,
                    }))}
                    empty={<p className="px-5 py-8 text-center text-sm text-muted-foreground">No replies yet.</p>}
                  />
                </div>
                {selectedTicket.status !== "CLOSED" ? (
                  <div className="flex items-end gap-2">
                    <Textarea
                      rows={2}
                      placeholder="Write a reply"
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      className="min-h-[60px] resize-none"
                      aria-label="Reply"
                    />
                    <Button onClick={sendMessage} disabled={!newMessage.trim() || sendingMessage}>
                      {sendingMessage ? "Sending…" : "Send"}
                    </Button>
                  </div>
                ) : null}
              </>
            ) : null}
          </DialogContent>
        </Dialog>
      </DashboardLayout>
    </PremiumProtection>
  );
}
