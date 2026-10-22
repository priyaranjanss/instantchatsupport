"use client";

import { useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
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
    DialogTrigger,
} from "@/components/ui/dialog";
import {
    Ticket,
    Plus,
    MessageSquare,
    Clock,
    CheckCircle,
    XCircle,
    AlertCircle,
    Loader2,
    LogOut,
    Filter,
    Search,
    Mail,
    User as UserIcon,
    Building2,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { Alert, AlertDescription } from "@/components/ui/alert";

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

    const getStatusIcon = (status: string) => {
        switch (status) {
            case "OPEN":
                return <Clock className="h-4 w-4" />;
            case "IN_PROGRESS":
                return <AlertCircle className="h-4 w-4" />;
            case "CLOSED":
                return <CheckCircle className="h-4 w-4" />;
            default:
                return <Ticket className="h-4 w-4" />;
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case "OPEN":
                return "bg-blue-100 text-blue-800 border-blue-200";
            case "IN_PROGRESS":
                return "bg-yellow-100 text-yellow-800 border-yellow-200";
            case "CLOSED":
                return "bg-green-100 text-green-800 border-green-200";
            default:
                return "bg-gray-100 text-gray-800 border-gray-200";
        }
    };

    const getPriorityColor = (priority: string) => {
        switch (priority) {
            case "URGENT":
                return "bg-red-100 text-red-800 border-red-200";
            case "HIGH":
                return "bg-orange-100 text-orange-800 border-orange-200";
            case "MEDIUM":
                return "bg-blue-100 text-blue-800 border-blue-200";
            case "LOW":
                return "bg-gray-100 text-gray-800 border-gray-200";
            default:
                return "bg-gray-100 text-gray-800 border-gray-200";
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

    // Login screen
    if (!session) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background bg-brand-mesh p-4">
                <Card className="max-w-md w-full shadow-2xl border-0">
                    <CardHeader className="text-center space-y-4 pb-8">
                        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary mx-auto shadow-lg">
                            <Ticket className="h-8 w-8 text-white" />
                        </div>
                        <div>
                            <CardTitle className="text-lg text-primary">
                                My Tickets
                            </CardTitle>
                            <CardDescription className="text-base mt-2">
                                Access your support tickets
                            </CardDescription>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleLogin} className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="name" className="flex items-center gap-2">
                                    <UserIcon className="h-4 w-4 text-muted-foreground" />
                                    Your Name
                                </Label>
                                <Input
                                    id="name"
                                    required
                                    placeholder="John Doe"
                                    value={loginForm.name}
                                    onChange={(e) => setLoginForm({ ...loginForm, name: e.target.value })}
                                    className="h-11"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="email" className="flex items-center gap-2">
                                    <Mail className="h-4 w-4 text-muted-foreground" />
                                    Email Address
                                </Label>
                                <Input
                                    id="email"
                                    type="email"
                                    required
                                    placeholder="john@example.com"
                                    value={loginForm.email}
                                    onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                                    className="h-11"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="accessCode">Ticket access code</Label>
                                <Input
                                    id="accessCode"
                                    required
                                    placeholder="Paste the access code from your ticket"
                                    value={loginForm.accessCode}
                                    onChange={(e) => setLoginForm({ ...loginForm, accessCode: e.target.value })}
                                    className="h-11"
                                />
                            </div>
                            <Button type="submit" className="w-full h-11 text-base font-semibold">
                                Access My Tickets
                            </Button>
                        </form>
                        <p className="text-xs text-muted-foreground text-center mt-6">
                            Use the access code shown when the ticket was created. Name and email alone cannot open tickets.
                        </p>
                    </CardContent>
                </Card>
            </div>
        );
    }

    // Main portal
    return (
        <div className="min-h-screen bg-background bg-brand-mesh">
            {/* Header */}
            <div className="bg-white border-b shadow-sm sticky top-0 z-10">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center">
                                <Ticket className="h-5 w-5 text-white" />
                            </div>
                            <div>
                                <h1 className="text-lg text-gray-900">My Tickets</h1>
                                <p className="text-sm text-muted-foreground">
                                    {session.name} • {session.email}
                                </p>
                            </div>
                        </div>
                        <Button variant="outline" size="sm" onClick={handleLogout}>
                            <LogOut className="h-4 w-4 mr-2" />
                            Logout
                        </Button>
                    </div>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Actions Bar */}
                <div className="flex flex-col sm:flex-row gap-4 mb-6">
                    <div className="flex-1 relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Search tickets..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-10"
                        />
                    </div>
                    <Select value={statusFilter} onValueChange={setStatusFilter}>
                        <SelectTrigger className="w-full sm:w-[180px]">
                            <Filter className="h-4 w-4 mr-2" />
                            <SelectValue placeholder="Filter by status" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Statuses</SelectItem>
                            <SelectItem value="OPEN">Open</SelectItem>
                            <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                            <SelectItem value="CLOSED">Closed</SelectItem>
                        </SelectContent>
                    </Select>
                    <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
                        <DialogTrigger asChild>
                            <Button className="shadow-lg">
                                <Plus className="h-4 w-4 mr-2" />
                                Create Ticket
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-2xl">
                            <DialogHeader>
                                <DialogTitle>Create New Ticket</DialogTitle>
                                <DialogDescription>
                                    Fill out the form below to submit a new support ticket
                                </DialogDescription>
                            </DialogHeader>
                            <form onSubmit={handleCreateTicket} className="space-y-4">
                                <div className="space-y-2">
                                    <Label htmlFor="subject">Subject</Label>
                                    <Input
                                        id="subject"
                                        required
                                        placeholder="Brief summary of your issue"
                                        value={newTicket.subject}
                                        onChange={(e) => setNewTicket({ ...newTicket, subject: e.target.value })}
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="priority">Priority</Label>
                                        <Select
                                            value={newTicket.priority}
                                            onValueChange={(value) => setNewTicket({ ...newTicket, priority: value })}
                                        >
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="LOW">Low</SelectItem>
                                                <SelectItem value="MEDIUM">Medium</SelectItem>
                                                <SelectItem value="HIGH">High</SelectItem>
                                                <SelectItem value="URGENT">Urgent</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="department">Department (Optional)</Label>
                                        <Input
                                            id="department"
                                            placeholder="e.g., Sales, Technical"
                                            value={newTicket.department}
                                            onChange={(e) => setNewTicket({ ...newTicket, department: e.target.value })}
                                        />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="description">Description</Label>
                                    <Textarea
                                        id="description"
                                        required
                                        placeholder="Describe your issue in detail..."
                                        rows={6}
                                        value={newTicket.description}
                                        onChange={(e) => setNewTicket({ ...newTicket, description: e.target.value })}
                                    />
                                </div>
                                <div className="flex justify-end gap-2 pt-4">
                                    <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>
                                        Cancel
                                    </Button>
                                    <Button type="submit" disabled={creating}>
                                        {creating ? (
                                            <>
                                                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                                Creating...
                                            </>
                                        ) : (
                                            <>
                                                <Plus className="h-4 w-4 mr-2" />
                                                Create Ticket
                                            </>
                                        )}
                                    </Button>
                                </div>
                            </form>
                        </DialogContent>
                    </Dialog>
                </div>

                {/* Tickets List */}
                {loading ? (
                    <div className="flex items-center justify-center py-12">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    </div>
                ) : filteredTickets.length === 0 ? (
                    <Card className="shadow-lg">
                        <CardContent className="py-12 text-center">
                            <Ticket className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                            <h3 className="text-sm font-semibold mb-2">No tickets found</h3>
                            <p className="text-muted-foreground mb-6">
                                {searchQuery || statusFilter !== "all"
                                    ? "Try adjusting your filters"
                                    : "Create your first support ticket to get started"}
                            </p>
                            {!searchQuery && statusFilter === "all" && (
                                <Button onClick={() => setIsCreateOpen(true)}>
                                    <Plus className="h-4 w-4 mr-2" />
                                    Create Your First Ticket
                                </Button>
                            )}
                        </CardContent>
                    </Card>
                ) : (
                    <div className="grid gap-4">
                        {filteredTickets.map((ticket) => (
                            <Card
                                key={ticket.id}
                                className="hover:shadow-lg transition-shadow cursor-pointer"
                                onClick={() => router.push(`/my-tickets/${ticket.id}`)}
                            >
                                <CardContent className="p-6">
                                    <div className="flex items-start justify-between gap-4">
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 mb-2">
                                                <h3 className="text-sm font-semibold truncate">{ticket.subject}</h3>
                                            </div>
                                            <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
                                                {ticket.description}
                                            </p>
                                            <div className="flex flex-wrap items-center gap-2">
                                                <Badge variant="outline" className={getStatusColor(ticket.status)}>
                                                    {getStatusIcon(ticket.status)}
                                                    <span className="ml-1">{ticket.status.replace("_", " ")}</span>
                                                </Badge>
                                                <Badge variant="outline" className={getPriorityColor(ticket.priority)}>
                                                    {ticket.priority}
                                                </Badge>
                                                {ticket.department && (
                                                    <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20">
                                                        <Building2 className="h-3 w-3 mr-1" />
                                                        {ticket.department}
                                                    </Badge>
                                                )}
                                                <Badge variant="outline" className="bg-gray-100 text-gray-800">
                                                    <MessageSquare className="h-3 w-3 mr-1" />
                                                    {ticket._count.messages} messages
                                                </Badge>
                                            </div>
                                        </div>
                                        <div className="text-right flex-shrink-0">
                                            <p className="text-xs text-muted-foreground mb-1">{ticket.chatbot.name}</p>
                                            <p className="text-xs text-muted-foreground">
                                                {formatDistanceToNow(new Date(ticket.createdAt), { addSuffix: true })}
                                            </p>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}



