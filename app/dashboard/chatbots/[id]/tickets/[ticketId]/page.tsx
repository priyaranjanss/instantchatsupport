"use client";

import { useState, useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { ArrowLeft, User, Clock, Send, Mail, Building2, Ticket, CheckCircle, AlertCircle, Calendar } from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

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
            case "OPEN": return "bg-blue-100 text-blue-800 border-blue-200 hover:bg-blue-200";
            case "IN_PROGRESS": return "bg-yellow-100 text-yellow-800 border-yellow-200 hover:bg-yellow-200";
            case "CLOSED": return "bg-green-100 text-green-800 border-green-200 hover:bg-green-200";
            default: return "bg-gray-100 text-gray-800 border-gray-200";
        }
    };

    const getPriorityColor = (priority: string) => {
        switch (priority) {
            case "URGENT": return "bg-red-100 text-red-800 border-red-200";
            case "HIGH": return "bg-orange-100 text-orange-800 border-orange-200";
            case "MEDIUM": return "bg-blue-100 text-blue-800 border-blue-200";
            case "LOW": return "bg-gray-100 text-gray-800 border-gray-200";
            default: return "bg-gray-100 text-gray-800";
        }
    }

    if (loading) return (
        <div className="h-full flex items-center justify-center p-8">
            <div className="flex flex-col items-center gap-2">
                <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                <p className="text-muted-foreground">Loading ticket details...</p>
            </div>
        </div>
    );

    if (!ticket) return (
        <div className="h-full flex items-center justify-center p-8">
            <Card className="w-full max-w-md text-center py-8">
                <CardContent>
                    <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold mb-2">Ticket Not Found</h3>
                    <p className="text-muted-foreground mb-4">You don't have permission to view this ticket or it doesn't exist.</p>
                    <Button onClick={() => router.back()}>Go Back</Button>
                </CardContent>
            </Card>
        </div>
    );

    return (
        <div className="flex min-h-0 flex-1 flex-col bg-gray-50/50">
            {/* Header */}
            <div className="bg-white border-b sticky top-0 z-10 px-6 py-4 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                        <Button variant="ghost" size="icon" onClick={() => router.back()} className="h-8 w-8 hover:bg-gray-100 rounded-full">
                            <ArrowLeft className="h-4 w-4" />
                        </Button>
                        <div>
                            <div className="flex items-center gap-2">
                                <h1 className="text-xl font-bold text-gray-900 line-clamp-1">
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
                <div className="md:col-span-2 lg:col-span-3 flex flex-col h-full bg-white border-r">
                    <div className="flex-1 overflow-y-auto p-6 space-y-6">
                        {/* Original Ticket Description as First Message */}
                        <div className="flex gap-4">
                            <Avatar className="h-10 w-10 border bg-blue-50">
                                <AvatarFallback className="text-blue-600 font-semibold">{ticket.name[0]?.toUpperCase()}</AvatarFallback>
                            </Avatar>
                            <div className="flex-1 space-y-1">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <span className="font-semibold text-sm text-gray-900">{ticket.name}</span>
                                        <span className="text-xs text-muted-foreground ml-2">Ticket Opener</span>
                                    </div>
                                    <span className="text-xs text-muted-foreground">
                                        {format(new Date(ticket.createdAt), "MMM d, yyyy 'at' h:mm a")}
                                    </span>
                                </div>
                                <div className="bg-blue-50/50 p-4 rounded-xl rounded-tl-sm border border-blue-100 text-sm text-gray-800 shadow-sm leading-relaxed prose prose-sm max-w-none prose-p:my-1 prose-a:text-blue-600 hover:prose-a:text-blue-500">
                                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                        {ticket.description}
                                    </ReactMarkdown>
                                </div>
                            </div>
                        </div>

                        {/* Divider */}
                        {ticket.messages.length > 0 && (
                            <div className="relative py-2">
                                <div className="absolute inset-0 flex items-center">
                                    <span className="w-full border-t" />
                                </div>
                                <div className="relative flex justify-center text-xs uppercase">
                                    <span className="bg-white px-2 text-muted-foreground font-medium">Messages</span>
                                </div>
                            </div>
                        )}

                        {/* Message History */}
                        {ticket.messages.map((msg: any) => (
                            <div key={msg.id} className={`flex gap-4 ${msg.isSupport ? "flex-row-reverse" : ""}`}>
                                <Avatar className={`h-8 w-8 border ${msg.isSupport ? "bg-primary text-primary-foreground" : "bg-gray-100"}`}>
                                    <AvatarFallback className={msg.isSupport ? "bg-primary text-white" : ""}>
                                        {msg.isSupport ? "S" : ticket.name[0]?.toUpperCase()}
                                    </AvatarFallback>
                                </Avatar>
                                <div className={`flex-1 space-y-1 max-w-[80%] ${msg.isSupport ? "items-end text-right" : ""}`}>
                                    <div className={`flex items-center gap-2 ${msg.isSupport ? "justify-end" : ""}`}>
                                        <span className="font-semibold text-sm text-gray-900">
                                            {msg.isSupport ? "Support Agent" : ticket.name}
                                        </span>
                                        <span className="text-xs text-muted-foreground">
                                            {formatDistanceToNow(new Date(msg.createdAt), { addSuffix: true })}
                                        </span>
                                    </div>
                                    <div
                                        className={`p-3 rounded-xl text-sm shadow-sm leading-relaxed border prose prose-sm max-w-none prose-p:my-1 prose-a:text-blue-600 hover:prose-a:text-blue-500 ${msg.isSupport
                                            ? "bg-primary/5 border-primary/20 text-gray-900 rounded-tr-sm text-left" // Support bubbles
                                            : "bg-white border-gray-200 text-gray-800 rounded-tl-sm" // User bubbles
                                            }`}
                                    >
                                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                            {msg.content}
                                        </ReactMarkdown>
                                    </div>
                                </div>
                            </div>
                        ))}
                        <div ref={messagesEndRef} />
                    </div>

                    {/* Reply Composer */}
                    <div className="border-t p-4 bg-gray-50/30">
                        <div className="bg-white rounded-lg border shadow-sm p-4 space-y-3">
                            <div className="flex justify-between items-center mb-2">
                                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Public Reply</span>
                            </div>
                            <Textarea
                                placeholder="Type your reply here..."
                                value={reply}
                                onChange={(e) => setReply(e.target.value)}
                                className="min-h-[100px] border-0 focus-visible:ring-0 resize-none p-0 text-base placeholder:text-gray-400"
                            />
                            <div className="flex justify-between items-center pt-2 border-t mt-2">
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
                <div className="hidden md:flex flex-col h-full bg-gray-50/50 p-6 space-y-6 overflow-y-auto">
                    {/* Customer Info Card */}
                    <Card className="shadow-sm border-gray-200">
                        <CardHeader className="pb-3 bg-gray-50/50 border-b">
                            <CardTitle className="text-sm font-semibold flex items-center gap-2">
                                <User className="w-4 h-4" />
                                Customer Info
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="pt-4 space-y-4">
                            <div className="flex items-center gap-3">
                                <Avatar className="h-12 w-12 border-2 border-white shadow-sm">
                                    <AvatarFallback className="bg-gradient-to-br from-primary/10 to-accent/10 text-primary font-semibold text-lg">{ticket.name[0]?.toUpperCase()}</AvatarFallback>
                                </Avatar>
                                <div>
                                    <p className="font-semibold text-gray-900">{ticket.name}</p>
                                    <p className="text-xs text-muted-foreground">Customer</p>
                                </div>
                            </div>
                            <div className="space-y-3 pt-2">
                                <div className="flex items-center gap-2 text-sm text-gray-600">
                                    <Mail className="w-4 h-4 text-muted-foreground" />
                                    <span>{ticket.email}</span>
                                </div>
                                {ticket.department && (
                                    <div className="flex items-center gap-2 text-sm text-gray-600">
                                        <Building2 className="w-4 h-4 text-muted-foreground" />
                                        <span>{ticket.department}</span>
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    {/* Ticket Metadata Card */}
                    <Card className="shadow-sm border-gray-200">
                        <CardHeader className="pb-3 bg-gray-50/50 border-b">
                            <CardTitle className="text-sm font-semibold flex items-center gap-2">
                                <Ticket className="w-4 h-4" />
                                Ticket Metadata
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="pt-4 space-y-5">
                            <div className="flex flex-col gap-1">
                                <label className="text-xs font-semibold text-muted-foreground uppercase flex items-center gap-1"><Ticket className="w-3 h-3" /> Ticket ID</label>
                                <p className="text-sm font-mono font-medium text-gray-900 bg-gray-100/50 px-2 py-1 rounded w-fit border">{ticket.id.slice(-6).toUpperCase()}</p>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-xs font-semibold text-muted-foreground uppercase">Created</label>
                                    <p className="text-sm mt-1 text-gray-700 font-medium">{format(new Date(ticket.createdAt), 'MMM d, yyyy')}</p>
                                </div>
                                <div>
                                    <label className="text-xs font-semibold text-muted-foreground uppercase">Updated</label>
                                    <p className="text-sm mt-1 text-gray-700 font-medium flex items-center gap-1">
                                        <Clock className="w-3 h-3" />
                                        {formatDistanceToNow(new Date(ticket.updatedAt), { addSuffix: true })}
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
