"use client";

import { useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import PortalFrame from "@/components/site/portal-frame";
import {
    EmptyState,
    Field,
    LoadingRows,
    SearchField,
    Segmented,
    StatusBadge,
    toTitle,
} from "@/components/console/page";
import { formatDistanceToNow } from "date-fns";

interface TicketData {
    id: string;
    subject: string;
    description: string;
    status: string;
    priority: string;
    department: string | null;
    createdAt: string;
    chatbot: {
        name: string;
        id: string;
    };
    _count: {
        messages: number;
    };
}

export default function MyTicketsPage() {
    const searchParams = useSearchParams();
    const router = useRouter();

    type TicketSession = {
        name: string;
        email: string;
        chatbotId?: string;
        tokens: Record<string, string>;
    };
    const [session, setSession] = useState<TicketSession | null>(null);
    const [tickets, setTickets] = useState<TicketData[]>([]);
    const [loading, setLoading] = useState(true);
    const [creating, setCreating] = useState(false);
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [statusFilter, setStatusFilter] = useState<string>("all");
    const [searchQuery, setSearchQuery] = useState("");

    const [loginForm, setLoginForm] = useState({
        name: "",
        email: "",
        accessCode: "",
    });

    const [newTicket, setNewTicket] = useState({
        subject: "",
        description: "",
        priority: "MEDIUM",
        department: "",
    });

    useEffect(() => {
        // Check for auto-login from URL params
        const stored = localStorage.getItem("ticketSession");
        const existing: TicketSession | null = stored
            ? { tokens: {}, ...JSON.parse(stored) }
            : null;
        const accessParam = searchParams.get("access");
        const chatbotParam = searchParams.get("chatbot") || existing?.chatbotId;

        if (existing || accessParam) {
            const sessionData: TicketSession = {
                name: existing?.name || "Visitor",
                email: existing?.email || "",
                chatbotId: chatbotParam,
                tokens: { ...(existing?.tokens || {}) },
            };
            if (accessParam) {
                sessionData.tokens[accessParam.slice(0, 8)] = accessParam;
                window.history.replaceState(null, "", "/my-tickets");
            }
            setSession(sessionData);
            localStorage.setItem("ticketSession", JSON.stringify(sessionData));
            fetchTickets(sessionData);
        } else {
            setLoading(false);
        }
    }, [searchParams]);

    const fetchTickets = async (sessionData: TicketSession) => {
        try {
            setLoading(true);
            const tokens = Object.values(sessionData.tokens || {});
            if (tokens.length === 0) {
                setTickets([]);
                return;
            }
            const mapped: Record<string, string> = {};
            const found: TicketData[] = [];
            for (const token of tokens) {
                const res = await fetch("/api/public/my-tickets/lookup", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ tokens: [token] }),
                });
                if (!res.ok) continue;
                const data: TicketData[] = await res.json();
                for (const ticket of data) {
                    mapped[ticket.id] = token;
                    if (!found.some((item) => item.id === ticket.id)) found.push(ticket);
                }
            }
            const nextSession = { ...sessionData, tokens: mapped };
            setSession(nextSession);
            localStorage.setItem("ticketSession", JSON.stringify(nextSession));
            setTickets(found);
        } catch (error) {
            console.error("Error fetching tickets:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        const tokens: Record<string, string> = {};
        if (loginForm.accessCode.trim()) {
            tokens[loginForm.accessCode.trim().slice(0, 8)] = loginForm.accessCode.trim();
        }
        const sessionData: TicketSession = {
            name: loginForm.name,
            email: loginForm.email,
            tokens,
        };
        setSession(sessionData);
        localStorage.setItem("ticketSession", JSON.stringify(sessionData));
        fetchTickets(sessionData);
    };

    const handleLogout = () => {
        setSession(null);
        localStorage.removeItem("ticketSession");
        setTickets([]);
    };

    const handleCreateTicket = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!session) return;

        setCreating(true);
        try {
            const res = await fetch("/api/public/my-tickets", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    chatbotId: session.chatbotId,
                    name: session.name,
                    email: session.email,
                    ...newTicket,
                }),
            });

            if (res.ok) {
                const created = await res.json();
                const nextSession = {
                    ...session,
                    tokens: {
                        ...session.tokens,
                        [created.id]: created.accessToken,
                    },
                };
                setSession(nextSession);
                localStorage.setItem("ticketSession", JSON.stringify(nextSession));
                setIsCreateOpen(false);
                setNewTicket({
                    subject: "",
                    description: "",
                    priority: "MEDIUM",
                    department: "",
                });
                fetchTickets(nextSession);
            }
        } catch (error) {
            console.error("Error creating ticket:", error);
        } finally {
            setCreating(false);
        }
    };

    const filteredTickets = tickets.filter((ticket) => {
        const matchesStatus = statusFilter === "all" || ticket.status === statusFilter;
        const matchesSearch =
            searchQuery === "" ||
            ticket.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
            ticket.description.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesStatus && matchesSearch;
    });

    if (!session) {
        return (
            <PortalFrame
                title="Track your support tickets"
                description="Enter your details and the access code from your ticket confirmation to see replies."
            >
                <form onSubmit={handleLogin} className="space-y-4 rounded-lg border border-border bg-white p-6">
                    <Field label="Name" htmlFor="name">
                        <Input
                            id="name"
                            required
                            value={loginForm.name}
                            onChange={(e) => setLoginForm({ ...loginForm, name: e.target.value })}
                            autoComplete="name"
                        />
                    </Field>
                    <Field label="Email" htmlFor="email">
                        <Input
                            id="email"
                            type="email"
                            required
                            value={loginForm.email}
                            onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                            autoComplete="email"
                        />
                    </Field>
                    <Field label="Ticket access code" htmlFor="accessCode" hint="You received this when the ticket was created.">
                        <Input
                            id="accessCode"
                            value={loginForm.accessCode}
                            onChange={(e) => setLoginForm({ ...loginForm, accessCode: e.target.value })}
                        />
                    </Field>
                    <Button type="submit" className="w-full">
                        View my tickets
                    </Button>
                </form>
            </PortalFrame>
        );
    }

    return (
        <PortalFrame width="regular" context={session.name ? `Signed in as ${session.name}` : "My tickets"}>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <h1 className="text-xl font-semibold">My tickets</h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        {tickets.length} ticket{tickets.length === 1 ? "" : "s"}
                        {session.email ? ` for ${session.email}` : ""}
                    </p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" onClick={handleLogout}>
                        Sign out
                    </Button>
                    {session.chatbotId ? (
                        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
                            <DialogTrigger asChild>
                                <Button>New ticket</Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-lg">
                                <DialogHeader>
                                    <DialogTitle>New ticket</DialogTitle>
                                    <DialogDescription>We will reply by email and on this page.</DialogDescription>
                                </DialogHeader>
                                <form onSubmit={handleCreateTicket} className="space-y-4">
                                    <Field label="Subject" htmlFor="new-subject">
                                        <Input
                                            id="new-subject"
                                            required
                                            value={newTicket.subject}
                                            onChange={(e) => setNewTicket({ ...newTicket, subject: e.target.value })}
                                        />
                                    </Field>
                                    <Field label="Details" htmlFor="new-description">
                                        <Textarea
                                            id="new-description"
                                            required
                                            rows={5}
                                            value={newTicket.description}
                                            onChange={(e) => setNewTicket({ ...newTicket, description: e.target.value })}
                                        />
                                    </Field>
                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <Field label="Priority" htmlFor="new-priority">
                                            <select
                                                id="new-priority"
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
                                        <Field label="Department" htmlFor="new-department" hint="Optional">
                                            <Input
                                                id="new-department"
                                                value={newTicket.department}
                                                onChange={(e) => setNewTicket({ ...newTicket, department: e.target.value })}
                                            />
                                        </Field>
                                    </div>
                                    <div className="flex justify-end gap-2">
                                        <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>
                                            Cancel
                                        </Button>
                                        <Button type="submit" disabled={creating}>
                                            {creating ? "Creating…" : "Create ticket"}
                                        </Button>
                                    </div>
                                </form>
                            </DialogContent>
                        </Dialog>
                    ) : null}
                </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2">
                <SearchField value={searchQuery} onChange={setSearchQuery} placeholder="Search tickets" />
                <Segmented
                    label="Status"
                    value={statusFilter}
                    onChange={setStatusFilter}
                    options={[
                        { value: "all", label: "All" },
                        { value: "OPEN", label: "Open" },
                        { value: "IN_PROGRESS", label: "In progress" },
                        { value: "CLOSED", label: "Closed" },
                    ]}
                />
            </div>

            <div className="mt-4 overflow-hidden rounded-lg border border-border bg-white">
                {loading ? (
                    <LoadingRows rows={3} />
                ) : filteredTickets.length === 0 ? (
                    <EmptyState
                        title={tickets.length === 0 ? "No tickets found" : "No tickets match"}
                        description={
                            tickets.length === 0
                                ? "Check the access code from your confirmation email."
                                : "Try another search or status."
                        }
                    />
                ) : (
                    <ul className="divide-y divide-border">
                        {filteredTickets.map((ticket) => (
                            <li key={ticket.id}>
                                <button
                                    type="button"
                                    onClick={() => router.push(`/my-tickets/${ticket.id}`)}
                                    className="flex w-full items-start justify-between gap-4 px-5 py-4 text-left hover:bg-muted/40"
                                >
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-medium">{ticket.subject}</p>
                                        <p className="mt-1 truncate text-sm text-muted-foreground">{ticket.description}</p>
                                        <p className="mt-2 text-xs text-muted-foreground">
                                            {ticket.chatbot.name} · {ticket._count.messages} message
                                            {ticket._count.messages === 1 ? "" : "s"} ·{" "}
                                            {formatDistanceToNow(new Date(ticket.createdAt), { addSuffix: true })}
                                        </p>
                                    </div>
                                    <div className="flex shrink-0 flex-col items-end gap-1.5">
                                        <StatusBadge status={ticket.status} />
                                        <span className="text-xs text-muted-foreground">{toTitle(ticket.priority)}</span>
                                    </div>
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </PortalFrame>
    );
}
