"use client";

import { useState, useEffect, useRef } from "react";
import { useParams, useSearchParams, useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
    ArrowLeft,
    Send,
    Loader2,
    Clock,
    CheckCircle,
    AlertCircle,
    Building2,
    User as UserIcon,
    Headphones,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface Message {
    id: string;
    content: string;
    isSupport: boolean;
    createdAt: string;
}

interface TicketDetail {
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
    messages: Message[];
}

export default function TicketDetailPage() {
    const params = useParams();
    const searchParams = useSearchParams();
    const router = useRouter();
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const ticketId = params.ticketId as string;
    const email = searchParams.get("email");
    const name = searchParams.get("name");

    const [ticket, setTicket] = useState<TicketDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [newMessage, setNewMessage] = useState("");

    useEffect(() => {
        if (!email || !name) {
            router.push("/my-tickets");
            return;
        }
        fetchTicket();
    }, [ticketId, email, name]);

    useEffect(() => {
        scrollToBottom();
    }, [ticket?.messages]);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    const fetchTicket = async () => {
        try {
            setLoading(true);
            const res = await fetch(`/api/public/my-tickets/${ticketId}?email=${email}&name=${name}`);
            if (res.ok) {
                const data = await res.json();
                setTicket(data);
            } else {
                router.push("/my-tickets");
            }
        } catch (error) {
            console.error("Error fetching ticket:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newMessage.trim() || !email || !name) return;

        setSending(true);
        try {
            const res = await fetch(`/api/public/my-tickets/${ticketId}/messages`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email,
                    name,
                    content: newMessage,
                }),
            });

            if (res.ok) {
                setNewMessage("");
                fetchTicket();
            }
        } catch (error) {
            console.error("Error sending message:", error);
        } finally {
            setSending(false);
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
                return null;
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

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background bg-brand-mesh">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    if (!ticket) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background bg-brand-mesh">
                <Card className="max-w-md w-full">
                    <CardContent className="pt-6 text-center">
                        <p className="text-muted-foreground">Ticket not found</p>
                        <Button onClick={() => router.push("/my-tickets")} className="mt-4">
                            Back to Tickets
                        </Button>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-background bg-brand-mesh">
            {/* Header */}
            <div className="bg-white border-b shadow-sm sticky top-0 z-10">
                <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
                    <div className="flex items-center gap-4">
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => router.push(`/my-tickets?email=${email}&name=${name}`)}
                        >
                            <ArrowLeft className="h-4 w-4 mr-2" />
                            Back
                        </Button>
                        <div className="flex-1">
                            <h1 className="text-xl font-bold text-gray-900 truncate">{ticket.subject}</h1>
                            <p className="text-sm text-muted-foreground">{ticket.chatbot.name}</p>
                        </div>
                        <div className="flex gap-2">
                            <Badge variant="outline" className={getStatusColor(ticket.status)}>
                                {getStatusIcon(ticket.status)}
                                <span className="ml-1">{ticket.status.replace("_", " ")}</span>
                            </Badge>
                            <Badge variant="outline" className={getPriorityColor(ticket.priority)}>
                                {ticket.priority}
                            </Badge>
                        </div>
                    </div>
                </div>
            </div>

            <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Ticket Info */}
                <Card className="mb-6 shadow-lg">
                    <CardHeader>
                        <div className="flex items-start justify-between">
                            <div className="flex-1">
                                <CardTitle className="text-size-page-title mb-2">{ticket.subject}</CardTitle>
                                <p className="text-muted-foreground">{ticket.description}</p>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="flex flex-wrap gap-3">
                            {ticket.department && (
                                <div className="flex items-center gap-2 text-sm">
                                    <Building2 className="h-4 w-4 text-muted-foreground" />
                                    <span className="font-medium">Department:</span>
                                    <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20">
                                        {ticket.department}
                                    </Badge>
                                </div>
                            )}
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <Clock className="h-4 w-4" />
                                Created {formatDistanceToNow(new Date(ticket.createdAt), { addSuffix: true })}
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Messages */}
                <Card className="shadow-lg">
                    <CardHeader>
                        <CardTitle className="text-lg">Conversation</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4 mb-6 max-h-[500px] overflow-y-auto">
                            {ticket.messages.length === 0 ? (
                                <p className="text-center text-muted-foreground py-8">
                                    No messages yet. Start the conversation below.
                                </p>
                            ) : (
                                ticket.messages.map((message) => (
                                    <div
                                        key={message.id}
                                        className={`flex gap-3 ${message.isSupport ? "flex-row" : "flex-row-reverse"}`}
                                    >
                                        <Avatar className={message.isSupport ? "bg-primary" : "bg-gray-500"}>
                                            <AvatarFallback className="text-white">
                                                {message.isSupport ? <Headphones className="h-4 w-4" /> : <UserIcon className="h-4 w-4" />}
                                            </AvatarFallback>
                                        </Avatar>
                                        <div className={`flex-1 ${message.isSupport ? "" : "flex flex-col items-end"}`}>
                                            <div
                                                className={`rounded-lg px-4 py-3 max-w-[80%] ${message.isSupport
                                                        ? "bg-gray-100 text-gray-900"
                                                        : "bg-primary text-primary-foreground"
                                                    }`}
                                            >
                                                <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                                            </div>
                                            <p className="text-xs text-muted-foreground mt-1">
                                                {formatDistanceToNow(new Date(message.createdAt), { addSuffix: true })}
                                            </p>
                                        </div>
                                    </div>
                                ))
                            )}
                            <div ref={messagesEndRef} />
                        </div>

                        {/* Reply Form */}
                        {ticket.status !== "CLOSED" && (
                            <form onSubmit={handleSendMessage} className="border-t pt-4">
                                <div className="flex gap-2">
                                    <Textarea
                                        placeholder="Type your message..."
                                        value={newMessage}
                                        onChange={(e) => setNewMessage(e.target.value)}
                                        rows={3}
                                        className="resize-none"
                                        disabled={sending}
                                    />
                                    <Button type="submit" disabled={sending || !newMessage.trim()} className="self-end">
                                        {sending ? (
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                        ) : (
                                            <Send className="h-4 w-4" />
                                        )}
                                    </Button>
                                </div>
                            </form>
                        )}
                        {ticket.status === "CLOSED" && (
                            <div className="border-t pt-4 text-center">
                                <p className="text-sm text-muted-foreground">
                                    This ticket is closed. Contact support to reopen it.
                                </p>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
