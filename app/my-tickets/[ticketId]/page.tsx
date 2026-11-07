"use client";

import { useState, useEffect, useRef } from "react";
import { useParams, useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import PortalFrame from "@/components/site/portal-frame";
import { StatusBadge, toTitle } from "@/components/console/page";
import { formatDistanceToNow } from "date-fns";
import { SlackMessageThread, SlackChatMessage } from "@/components/chat/slack-message-thread";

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

    const [access, setAccess] = useState<string | null>(null);
    const [ticket, setTicket] = useState<TicketDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [newMessage, setNewMessage] = useState("");

    useEffect(() => {
        const urlToken = searchParams.get("access");
        let stored: { name?: string; email?: string; chatbotId?: string; tokens?: Record<string, string> } | null = null;
        try {
            stored = JSON.parse(localStorage.getItem("ticketSession") || "null");
        } catch { }
        const token = urlToken || stored?.tokens?.[ticketId] || null;
        if (!token) {
            router.push("/my-tickets");
            return;
        }
        if (urlToken) {
            // Persist keyed to this ticket id, then drop the token from the URL
            const nextSession = {
                name: stored?.name || "Visitor",
                email: stored?.email || "",
                chatbotId: stored?.chatbotId,
                tokens: { ...(stored?.tokens || {}), [ticketId]: urlToken },
            };
            localStorage.setItem("ticketSession", JSON.stringify(nextSession));
            window.history.replaceState(null, "", `/my-tickets/${ticketId}`);
        }
        setAccess(token);
        fetchTicket(token);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [ticketId, searchParams]);

    useEffect(() => {
        scrollToBottom();
    }, [ticket?.messages]);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    const fetchTicket = async (token: string) => {
        try {
            setLoading(true);
            const res = await fetch(`/api/public/my-tickets/${ticketId}`, {
                headers: { "x-ticket-access": token },
            });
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
        if (!newMessage.trim() || !access) return;

        setSending(true);
        try {
            const res = await fetch(`/api/public/my-tickets/${ticketId}/messages`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    accessToken: access,
                    content: newMessage,
                }),
            });

            if (res.ok) {
                setNewMessage("");
                fetchTicket(access);
            }
        } catch (error) {
            console.error("Error sending message:", error);
        } finally {
            setSending(false);
        }
    };

    if (loading) {
        return (
            <PortalFrame width="regular">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" /> Loading ticket…
                </div>
            </PortalFrame>
        );
    }

    if (!ticket) {
        return (
            <PortalFrame width="regular" title="Ticket not found" description="The link may have expired or the access code is wrong.">
                <Button onClick={() => router.push("/my-tickets")}>Back to my tickets</Button>
            </PortalFrame>
        );
    }

    return (
        <PortalFrame width="regular" context={ticket.chatbot.name}>
            <Link href="/my-tickets" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
                <ArrowLeft className="h-4 w-4" /> My tickets
            </Link>
            <div className="mt-3 flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-semibold">{ticket.subject}</h1>
                <StatusBadge status={ticket.status} />
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
                Opened {formatDistanceToNow(new Date(ticket.createdAt), { addSuffix: true })} · {toTitle(ticket.priority)} priority
                {ticket.department ? ` · ${ticket.department}` : ""}
            </p>

            <div className="mt-6 rounded-lg border border-border bg-white p-5">
                <p className="text-xs font-medium text-muted-foreground">Original request</p>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-6">{ticket.description}</p>
            </div>

            <div className="mt-4 overflow-hidden rounded-lg border border-border bg-white">
                <div className="border-b border-border px-5 py-3">
                    <p className="text-sm font-medium">Conversation</p>
                </div>
                <div className="max-h-[480px] overflow-y-auto">
                    <SlackMessageThread
                        messages={ticket.messages.map((message): SlackChatMessage => ({
                            id: message.id,
                            content: message.content,
                            createdAt: message.createdAt,
                            role: message.isSupport ? "support" : "customer",
                            author: message.isSupport ? "Support" : "You",
                        }))}
                        empty={<p className="px-5 py-10 text-center text-sm text-muted-foreground">No replies yet.</p>}
                    />
                    <div ref={messagesEndRef} />
                </div>
                {ticket.status !== "CLOSED" ? (
                    <form onSubmit={handleSendMessage} className="flex items-end gap-2 border-t border-border p-3">
                        <Textarea
                            placeholder="Write a reply"
                            value={newMessage}
                            onChange={(e) => setNewMessage(e.target.value)}
                            rows={2}
                            className="min-h-[60px] resize-none"
                            disabled={sending}
                            aria-label="Reply"
                        />
                        <Button type="submit" disabled={sending || !newMessage.trim()}>
                            {sending ? "Sending…" : "Send"}
                        </Button>
                    </form>
                ) : (
                    <p className="border-t border-border px-5 py-3 text-sm text-muted-foreground">
                        This ticket is closed. Open a new ticket if you need more help.
                    </p>
                )}
            </div>
        </PortalFrame>
    );
}
