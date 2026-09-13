"use client";

import { useState, useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Ticket, User, MessageSquare, Send, ArrowLeft, Clock, ShieldCheck, Mail, Globe, CheckCircle2, AlertCircle, Building2 } from "lucide-react";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { formatDistanceToNow, format } from "date-fns";
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import DashboardLayout from "@/components/dashboard-layout";
import { PremiumProtection } from "@/components/route-protection";
import { SlackMessageThread, SlackChatMessage } from "@/components/chat/slack-message-thread";

export default function TicketDetailPage() {
    const params = useParams();
    const router = useRouter();
    const chatbotId = params.id as string;
    const ticketId = params.ticketId as string;

    const [ticket, setTicket] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [reply, setReply] = useState("");
    const [sending, setSending] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        fetchTicket();
    }, [ticketId]);

    useEffect(() => {
        if (ticket) scrollToBottom();
    }, [ticket?.messages]);

    const fetchTicket = async () => {
        try {
            const token = localStorage.getItem("token");
            if (!token) return;

            const res = await fetch(
                `/api/chatbots/${chatbotId}/tickets/${ticketId}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );
            if (res.ok) {
                const data = await res.json();
                setTicket(data);
            }
        } catch (error) {
            console.error("Failed to fetch ticket:", error);
        } finally {
            setLoading(false);
        }
    };

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    const handleStatusChange = async (newStatus: string) => {
        try {
            const res = await fetch(
                `/api/chatbots/${chatbotId}/tickets/${ticketId}`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${localStorage.getItem("token")}`
                    },
                    body: JSON.stringify({ status: newStatus }),
                }
            );
            if (res.ok) {
                setTicket({ ...ticket, status: newStatus });
            }
        } catch (error) {
            console.error("Failed to update status:", error);
        }
    };

    const handlePriorityChange = async (newPriority: string) => {
        try {
            const res = await fetch(
                `/api/chatbots/${chatbotId}/tickets/${ticketId}`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${localStorage.getItem("token")}`
                    },
                    body: JSON.stringify({ priority: newPriority }),
                }
            );
            if (res.ok) {
                setTicket({ ...ticket, priority: newPriority });
            }
        } catch (error) {
            console.error("Failed to update priority:", error);
        }
    };

    const sendReply = async () => {
        if (!reply.trim()) return;
        setSending(true);

        try {
            const res = await fetch(
                `/api/chatbots/${chatbotId}/tickets/${ticketId}/messages`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${localStorage.getItem("token")}`
                    },
                    body: JSON.stringify({
                        content: reply,
                        isSupport: true,
                    }),
                }
            );

            if (res.ok) {
                const newMessage = await res.json();
                setTicket({
                    ...ticket,
                    messages: [...ticket.messages, newMessage],
                });
                setReply("");
            }
        } catch (error) {
            console.error("Failed to send reply:", error);
        } finally {
            setSending(false);
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case "OPEN": return "bg-emerald-500/10 text-emerald-600 border border-emerald-500/30 font-bold";
            case "IN_PROGRESS": return "bg-amber-500/10 text-amber-600 border border-amber-500/30 font-bold";
            case "CLOSED": return "bg-muted text-muted-foreground border border-border font-bold";
            default: return "bg-muted text-foreground border border-border font-bold";
        }
    };

    const getPriorityColor = (priority: string) => {
        switch (priority) {
            case "URGENT": return "bg-rose-500/10 text-rose-600 border border-rose-500/30 font-bold";
            case "HIGH": return "bg-orange-500/10 text-orange-600 border border-orange-500/30 font-bold";
            case "MEDIUM": return "bg-blue-500/10 text-blue-600 border border-blue-500/30 font-bold";
            case "LOW": return "bg-muted text-muted-foreground border border-border font-bold";
            default: return "bg-muted text-foreground border border-border font-bold";
        }
    };

    if (loading) {
        return (
            <PremiumProtection>
                <DashboardLayout title="Ticket" description="Support ticket details">
                    <LoadingSpinner icon={Ticket} label="Loading ticket details..." />
                </DashboardLayout>
            </PremiumProtection>
        );
    }

    if (!ticket) {
        return (
            <PremiumProtection>
                <DashboardLayout title="Ticket" description="Support ticket details">
                    <div className="flex h-full items-center justify-center p-8">
                        <section className="w-full max-w-md space-y-4 text-center">
                            <AlertCircle className="mx-auto h-12 w-12 text-red-500" />
                            <h3 className="text-lg font-semibold">Ticket Not Found</h3>
                            <p className="text-sm text-muted-foreground">
                                You don&apos;t have permission to view this ticket or it doesn&apos;t exist.
                            </p>
                            <Button onClick={() => router.back()}>Go Back</Button>
                        </section>
                    </div>
                </DashboardLayout>
            </PremiumProtection>
        );
    }

    return (
        <PremiumProtection>
            <DashboardLayout title="Ticket" description="Support ticket details">
        <div className="flex min-h-0 flex-1 flex-col">
            {/* Header */}
            <div className="border-b sticky top-0 z-10 px-6 py-4">
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                        <Button variant="ghost" size="icon" onClick={() => router.back()} className="h-8 w-8 hover:bg-muted rounded-sm">
                            <ArrowLeft className="h-4 w-4" />
                        </Button>
                        <div>
                            <div className="flex items-center gap-2">
                                <h1 className="text-xl font-bold text-foreground line-clamp-1">
                                    #{ticket.id.slice(-6).toUpperCase()} - {ticket.subject}
                                </h1>
                            </div>
                            <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1">
                                <span className="flex items-center gap-1">
                                    <Clock className="w-3 h-3" />
                                    Opened {formatDistanceToNow(new Date(ticket.createdAt), { addSuffix: true })}
                                </span>
                                <span>•</span>
                                <span className="flex items-center gap-1">
                                    <Mail className="w-3 h-3" />
                                    {ticket.email}
                                </span>
                            </div>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <Select value={ticket.priority} onValueChange={handlePriorityChange}>
                            <SelectTrigger className={`w-[130px] h-9 border-0 ${getPriorityColor(ticket.priority)}`}>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="LOW">Low</SelectItem>
                                <SelectItem value="MEDIUM">Medium</SelectItem>
                                <SelectItem value="HIGH">High</SelectItem>
                                <SelectItem value="URGENT">Urgent</SelectItem>
                            </SelectContent>
                        </Select>

                        <Select value={ticket.status} onValueChange={handleStatusChange}>
                            <SelectTrigger className={`w-[140px] h-9 border-0 ${getStatusColor(ticket.status)}`}>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="OPEN">Open</SelectItem>
                                <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                                <SelectItem value="CLOSED">Closed</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            </div>

            <div className="flex-1 overflow-hidden grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4">
                {/* Main Content: Messages */}
                <div className="md:col-span-2 lg:col-span-3 flex flex-col h-full border-r border-border">
                    <div className="flex-1 overflow-y-auto bg-card">
                        <SlackMessageThread
                            messages={[
                                {
                                    id: "opener",
                                    role: "customer" as const,
                                    author: ticket.name,
                                    createdAt: ticket.createdAt,
                                    content: (
                                        <div className="prose prose-sm max-w-none prose-p:my-1 prose-a:text-primary">
                                            <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                                {ticket.description}
                                            </ReactMarkdown>
                                        </div>
                                    ),
                                },
                                ...ticket.messages.map((msg: any): SlackChatMessage => ({
                                    id: msg.id,
                                    role: msg.isSupport ? "support" : "customer",
                                    author: msg.isSupport ? "Support Agent" : ticket.name,
                                    createdAt: msg.createdAt,
                                    content: (
                                        <div className="prose prose-sm max-w-none prose-p:my-1 prose-a:text-primary">
                                            <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                                {msg.content}
                                            </ReactMarkdown>
                                        </div>
                                    ),
                                })),
                            ]}
                        />
                        <div ref={messagesEndRef} />
                    </div>

                    {/* Reply Composer */}
                    <div className="border-t border-border p-4">
                        <div className="space-y-3">
                            <div className="flex justify-between items-center mb-2">
                                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Public Reply</span>
                            </div>
                            <Textarea
                                placeholder="Type your reply here..."
                                value={reply}
                                onChange={(e) => setReply(e.target.value)}
                                className="min-h-[100px] resize-none text-base placeholder:text-muted-foreground"
                            />
                            <div className="flex justify-between items-center pt-2 border-t border-border mt-2">
                                <div className="text-xs text-muted-foreground">
                                    Use **bold** and *italic* for formatting
                                </div>
                                <Button
                                    onClick={sendReply}
                                    disabled={!reply.trim() || sending}
                                    className="px-6"
                                >
                                    {sending ? "Sending..." : "Send Reply"}
                                    {!sending && <Send className="ml-2 w-4 h-4" />}
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Sidebar */}
                <div className="hidden md:flex flex-col h-full p-4 space-y-4 overflow-y-auto">
                    {/* Customer Info */}
                    <section className="space-y-4 border-b border-border pb-6">
                        <h2 className="text-sm font-semibold flex items-center gap-2">
                            <User className="w-4 h-4" />
                            Customer Info
                        </h2>
                        <div className="flex items-center gap-3">
                            <Avatar className="h-12 w-12">
                                <AvatarFallback className="bg-primary/10 text-primary font-semibold text-lg">{ticket.name[0]?.toUpperCase()}</AvatarFallback>
                            </Avatar>
                            <div>
                                <p className="font-semibold text-foreground">{ticket.name}</p>
                                <p className="text-xs text-muted-foreground">Customer</p>
                            </div>
                        </div>
                        <div className="space-y-3">
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <Mail className="w-4 h-4 text-muted-foreground" />
                                <span>{ticket.email}</span>
                            </div>
                            {ticket.department && (
                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                    <Building2 className="w-4 h-4 text-muted-foreground" />
                                    <span>{ticket.department}</span>
                                </div>
                            )}
                        </div>
                    </section>

                    {/* Ticket Metadata */}
                    <section className="space-y-4 border-b border-border pb-6">
                        <h2 className="text-sm font-semibold flex items-center gap-2">
                            <Ticket className="w-4 h-4" />
                            Ticket Metadata
                        </h2>
                        <div className="flex flex-col gap-1">
                            <label className="text-xs font-semibold text-muted-foreground uppercase flex items-center gap-1"><Ticket className="w-3 h-3" /> Ticket ID</label>
                            <p className="text-sm font-mono font-medium text-foreground">{ticket.id.slice(-6).toUpperCase()}</p>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="text-xs font-semibold text-muted-foreground uppercase">Created</label>
                                <p className="text-sm mt-1 text-foreground font-medium">{format(new Date(ticket.createdAt), 'MMM d, yyyy')}</p>
                            </div>
                            <div>
                                <label className="text-xs font-semibold text-muted-foreground uppercase">Updated</label>
                                <p className="text-sm mt-1 text-foreground font-medium flex items-center gap-1">
                                    <Clock className="w-3 h-3" />
                                    {formatDistanceToNow(new Date(ticket.updatedAt), { addSuffix: true })}
                                </p>
                            </div>
                        </div>
                    </section>
                </div>
            </div>
        </div>
            </DashboardLayout>
        </PremiumProtection>
    );
}
