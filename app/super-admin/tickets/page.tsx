"use client";

import { useEffect, useState } from "react";
import SuperAdminLayout from "@/components/super-admin-layout";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { alertDialog } from "@/components/ui/app-dialog";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { SlackMessageThread, type SlackChatMessage } from "@/components/chat/slack-message-thread";
import {
  Avatar,
  DetailList,
  EmptyState,
  Field,
  LoadingRows,
  Panel,
  SearchField,
  Segmented,
  StatusBadge,
  Toolbar,
  formatDate,
  formatNumber,
  formatRelative,
  toTitle,
} from "@/components/console/page";
import { PriorityLabel } from "@/components/console/ticket-table";

type UserSummary = { id: string; email: string; name: string | null } | null;

interface DeskMessage {
  id: string;
  content: string;
  createdAt: string;
  isAdmin?: boolean;
  isInternal?: boolean;
  userName?: string | null;
  userEmail?: string | null;
  fileUrl?: string | null;
  fileName?: string | null;
}

interface PlatformTicket {
  id: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  category: string;
  createdAt: string;
  updatedAt: string;
  user: UserSummary;
  assignedTo: UserSummary;
  messages?: DeskMessage[];
  _count?: { messages: number };
}

type DeskStats = {
  total: number;
  open: number;
  inProgress: number;
  waitingResponse: number;
  resolved: number;
  closed: number;
  unassigned: number;
};

type AdminOption = { id: string; name: string | null; email: string };

export default function SuperAdminTicketsPage() {
  const [tickets, setTickets] = useState<PlatformTicket[]>([]);
  const [stats, setStats] = useState<DeskStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [selected, setSelected] = useState<PlatformTicket | null>(null);
  const [admins, setAdmins] = useState<AdminOption[]>([]);
  const [reply, setReply] = useState("");
  const [internalNote, setInternalNote] = useState(false);
  const [sending, setSending] = useState(false);
  const [updating, setUpdating] = useState(false);

  const fetchTickets = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (statusFilter !== "ALL") params.append("status", statusFilter);
      if (priorityFilter !== "ALL") params.append("priority", priorityFilter);
      const res = await fetch(`/api/super-admin/tickets?${params}`);
      if (res.ok) {
        const data = await res.json();
        setTickets(Array.isArray(data.tickets) ? data.tickets : []);
        setStats(data.stats ?? null);
      }
    } catch (error) {
      console.error("Failed to fetch tickets:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, priorityFilter]);

  useEffect(() => {
    fetch("/api/super-admin/admins?role=SUPER_ADMIN&limit=100")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => setAdmins(data?.users ?? []))
      .catch(() => setAdmins([]));
  }, []);

  const loadTicket = async (id: string) => {
    const res = await fetch(`/api/super-admin/tickets/${id}`);
    if (res.ok) setSelected(await res.json());
  };

  const openTicket = (ticket: PlatformTicket) => {
    setSelected({ ...ticket, messages: [] });
    setReply("");
    setInternalNote(false);
    void loadTicket(ticket.id);
  };

  const updateTicket = async (patch: Record<string, string | null>) => {
    if (!selected) return;
    setUpdating(true);
    try {
      const res = await fetch(`/api/super-admin/tickets/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error || "Failed to update ticket");
      setSelected(await res.json());
      void fetchTickets();
    } catch (error: any) {
      void alertDialog({ title: "Could not update ticket", description: error.message, tone: "error" });
    } finally {
      setUpdating(false);
    }
  };

  const sendReply = async () => {
    if (!selected || !reply.trim()) return;
    setSending(true);
    try {
      const res = await fetch(`/api/super-admin/tickets/${selected.id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: reply, isInternal: internalNote }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error || "Failed to send reply");
      setReply("");
      await loadTicket(selected.id);
      void fetchTickets();
    } catch (error: any) {
      void alertDialog({ title: "Could not send", description: error.message, tone: "error" });
    } finally {
      setSending(false);
    }
  };

  const query = search.trim().toLowerCase();
  const visible = query
    ? tickets.filter(
        (t) =>
          t.title.toLowerCase().includes(query) ||
          t.description.toLowerCase().includes(query) ||
          t.user?.email.toLowerCase().includes(query)
      )
    : tickets;

  const customerName = selected?.user?.name || selected?.user?.email?.split("@")[0] || "Customer";

  return (
    <SuperAdminLayout
      title="Support desk"
      description="Tickets customers open from Help & support. Replies reach them in the dashboard and by email."
      actions={
        <Button variant="outline" onClick={fetchTickets} disabled={loading}>
          Refresh
        </Button>
      }
    >
      <Toolbar>
        <SearchField value={search} onChange={setSearch} placeholder="Search subject or customer" className="sm:w-72" />
        <Segmented
          label="Status"
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            { value: "ALL", label: "All", count: stats?.total },
            { value: "OPEN", label: "Open", count: stats?.open },
            { value: "IN_PROGRESS", label: "In progress", count: stats?.inProgress },
            { value: "WAITING_RESPONSE", label: "Waiting", count: stats?.waitingResponse },
            { value: "RESOLVED", label: "Resolved", count: stats?.resolved },
            { value: "CLOSED", label: "Closed", count: stats?.closed },
          ]}
        />
        <select
          aria-label="Priority"
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="native-select w-auto min-w-[140px]"
        >
          <option value="ALL">All priorities</option>
          <option value="URGENT">Urgent</option>
          <option value="HIGH">High</option>
          <option value="MEDIUM">Medium</option>
          <option value="LOW">Low</option>
        </select>
        {stats?.unassigned ? (
          <span className="text-xs text-muted-foreground">{formatNumber(stats.unassigned)} unassigned</span>
        ) : null}
      </Toolbar>

      <Panel flush>
        {loading ? (
          <LoadingRows rows={5} />
        ) : visible.length === 0 ? (
          <EmptyState
            title={tickets.length === 0 ? "No tickets" : "No tickets match"}
            description={tickets.length === 0 ? "Customer tickets will appear here." : "Try a different search or filter."}
          />
        ) : (
          <Table>
            <THead>
              <tr>
                <TH>Subject</TH>
                <TH>Customer</TH>
                <TH>Category</TH>
                <TH>Status</TH>
                <TH>Priority</TH>
                <TH>Assignee</TH>
                <TH className="text-right">Updated</TH>
              </tr>
            </THead>
            <TBody>
              {visible.map((ticket) => (
                <TR key={ticket.id} className="cursor-pointer" onClick={() => openTicket(ticket)}>
                  <TD className="max-w-[320px]">
                    <p className="truncate font-medium">{ticket.title}</p>
                    <p className="truncate text-xs text-muted-foreground">{ticket.description}</p>
                  </TD>
                  <TD>
                    <div className="flex items-center gap-2.5">
                      <Avatar name={ticket.user?.name || ticket.user?.email || "Customer"} className="h-7 w-7 text-[11px]" />
                      <div className="min-w-0">
                        <p className="truncate">{ticket.user?.name || ticket.user?.email?.split("@")[0] || "—"}</p>
                        <p className="truncate text-xs text-muted-foreground">{ticket.user?.email}</p>
                      </div>
                    </div>
                  </TD>
                  <TD className="text-muted-foreground">{toTitle(ticket.category)}</TD>
                  <TD>
                    <StatusBadge status={ticket.status} />
                  </TD>
                  <TD>
                    <PriorityLabel priority={ticket.priority} />
                  </TD>
                  <TD className="text-muted-foreground">
                    {ticket.assignedTo ? ticket.assignedTo.name || ticket.assignedTo.email : "Unassigned"}
                  </TD>
                  <TD className="whitespace-nowrap text-right text-muted-foreground">{formatRelative(ticket.updatedAt)}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </Panel>

      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="flex max-h-[90vh] max-w-3xl flex-col">
          {selected ? (
            <>
              <DialogHeader>
                <DialogTitle>{selected.title}</DialogTitle>
                <DialogDescription>
                  {selected.user?.email || "Unknown customer"} · {toTitle(selected.category)} · opened{" "}
                  {formatRelative(selected.createdAt)}
                </DialogDescription>
              </DialogHeader>

              <div className="grid min-h-0 flex-1 gap-4 md:grid-cols-[1fr_220px]">
                <div className="flex min-h-0 flex-col gap-3">
                  <div className="scroll-thin min-h-[200px] flex-1 overflow-y-auto rounded-md border border-border">
                    <p className="whitespace-pre-wrap border-b border-border bg-muted/40 px-5 py-3 text-sm leading-6">
                      {selected.description}
                    </p>
                    <SlackMessageThread
                      messages={(selected.messages || []).map(
                        (msg): SlackChatMessage => ({
                          id: msg.id,
                          content: msg.isInternal ? (
                            <span className="block rounded bg-amber-50 px-2 py-1 text-amber-900">
                              <span className="mr-1 text-xs font-medium">Internal note ·</span>
                              {msg.content}
                            </span>
                          ) : (
                            msg.content
                          ),
                          createdAt: msg.createdAt,
                          role: msg.isAdmin ? "support" : "customer",
                          author: msg.isAdmin ? msg.userName || msg.userEmail?.split("@")[0] || "Support" : customerName,
                          fileUrl: msg.fileUrl,
                          fileName: msg.fileName,
                        })
                      )}
                      empty={<p className="px-5 py-8 text-center text-sm text-muted-foreground">No replies yet.</p>}
                    />
                  </div>

                  <div className="space-y-2">
                    <Textarea
                      rows={3}
                      aria-label="Reply"
                      placeholder={internalNote ? "Note for administrators only" : "Reply to the customer"}
                      value={reply}
                      onChange={(e) => setReply(e.target.value)}
                      className="resize-none"
                    />
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <Switch id="internal-note" checked={internalNote} onCheckedChange={setInternalNote} />
                        <Label htmlFor="internal-note" className="font-normal text-muted-foreground">
                          Internal note
                        </Label>
                      </div>
                      <Button onClick={sendReply} disabled={!reply.trim() || sending}>
                        {sending ? "Sending…" : internalNote ? "Add note" : "Send reply"}
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {internalNote
                        ? "Only administrators see internal notes."
                        : "The customer is notified in the dashboard and by email."}
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <Field label="Status" htmlFor="desk-status">
                    <select
                      id="desk-status"
                      className="native-select"
                      value={selected.status}
                      disabled={updating}
                      onChange={(e) => updateTicket({ status: e.target.value })}
                    >
                      <option value="OPEN">Open</option>
                      <option value="IN_PROGRESS">In progress</option>
                      <option value="WAITING_RESPONSE">Waiting on customer</option>
                      <option value="RESOLVED">Resolved</option>
                      <option value="CLOSED">Closed</option>
                    </select>
                  </Field>
                  <Field label="Priority" htmlFor="desk-priority">
                    <select
                      id="desk-priority"
                      className="native-select"
                      value={selected.priority}
                      disabled={updating}
                      onChange={(e) => updateTicket({ priority: e.target.value })}
                    >
                      <option value="URGENT">Urgent</option>
                      <option value="HIGH">High</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="LOW">Low</option>
                    </select>
                  </Field>
                  <Field label="Assignee" htmlFor="desk-assignee">
                    <select
                      id="desk-assignee"
                      className="native-select"
                      value={selected.assignedTo?.id ?? ""}
                      disabled={updating}
                      onChange={(e) => updateTicket({ assignedToId: e.target.value || null })}
                    >
                      <option value="">Unassigned</option>
                      {admins.map((admin) => (
                        <option key={admin.id} value={admin.id}>
                          {admin.name || admin.email}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <DetailList
                    items={[
                      { label: "Messages", value: formatNumber(selected._count?.messages) },
                      { label: "Opened", value: formatDate(selected.createdAt) },
                      { label: "Updated", value: formatRelative(selected.updatedAt) },
                    ]}
                  />
                </div>
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </SuperAdminLayout>
  );
}
