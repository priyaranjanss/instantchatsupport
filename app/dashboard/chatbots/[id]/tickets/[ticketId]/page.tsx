"use client";

import { useState, useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, DetailList, EmptyState, Field, Panel, StatusBadge } from "@/components/console/page";
import { formatDistanceToNow, format } from "date-fns";
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import DashboardLayout from "@/components/dashboard-layout";
import { PremiumProtection } from "@/components/route-protection";
import { SlackMessageThread, SlackChatMessage } from "@/components/chat/slack-message-thread";
import { loadVisitorTicket } from "@/lib/visitor-ticket-cache";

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
        let cancelled = false;
        setLoading(true);
        loadVisitorTicket(chatbotId, ticketId).then((data) => {
            if (cancelled) return;
            setTicket(data);
            setLoading(false);
        });
        return () => {
            cancelled = true;
        };
    }, [chatbotId, ticketId]);

    useEffect(() => {
        if (ticket) scrollToBottom();
    }, [ticket?.messages]);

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
                        "Content-Type": "application/json"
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
                        "Content-Type": "application/json"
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
                        "Content-Type": "application/json"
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

    const renderMarkdown = (text: string) => (
        <div className="prose prose-sm max-w-none text-foreground prose-p:my-1 prose-a:text-primary">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{text}</ReactMarkdown>
        </div>
    );

    if (loading) {
        return (
            <PremiumProtection>
                <DashboardLayout
                    fullHeight
                    title="Ticket"
                    backHref={`/dashboard/chatbots/${chatbotId}/tickets`}
                    description="Loading the conversation…"
                >
                    <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
                        <section className="console-panel min-h-[320px] space-y-3 p-4" aria-busy="true" aria-label="Loading messages">
                            <div className="h-16 w-2/3 animate-pulse rounded-2xl bg-muted" />
                            <div className="ml-auto h-12 w-1/2 animate-pulse rounded-2xl bg-muted" />
                            <div className="h-20 w-3/5 animate-pulse rounded-2xl bg-muted" />
                        </section>
                        <aside className="console-panel space-y-3 p-4" aria-busy="true" aria-label="Loading ticket details">
                            <div className="h-4 w-24 animate-pulse rounded bg-muted" />
                            <div className="h-10 w-full animate-pulse rounded bg-muted" />
                            <div className="h-10 w-full animate-pulse rounded bg-muted" />
                        </aside>
                    </div>
                </DashboardLayout>
            </PremiumProtection>
        );
    }

    if (!ticket) {
        return (
            <PremiumProtection>
                <DashboardLayout title="Ticket not found" backHref={`/dashboard/chatbots/${chatbotId}/tickets`}>
                    <Panel>
                        <EmptyState
                            title="This ticket doesn't exist"
                            description="It may have been deleted."
                            action={<Button onClick={() => router.push(`/dashboard/chatbots/${chatbotId}/tickets`)}>Back to tickets</Button>}
                        />
                    </Panel>
                </DashboardLayout>
            </PremiumProtection>
        );
    }

    return (
        <PremiumProtection>
            <DashboardLayout
                fullHeight
                title={ticket.subject}
                backHref={`/dashboard/chatbots/${chatbotId}/tickets`}
                meta={<StatusBadge status={ticket.status} />}
                description={`Opened ${formatDistanceToNow(new Date(ticket.createdAt), { addSuffix: true })} by ${ticket.name}`}
            >
                <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
                    <section className="flex min-h-0 flex-col overflow-hidden console-panel">
                        <div className="min-h-0 flex-1 overflow-y-auto">
                            <SlackMessageThread
                                messages={[
                                    {
                                        id: "opener",
                                        role: "customer" as const,
                                        author: ticket.name,
                                        createdAt: ticket.createdAt,
                                        content: renderMarkdown(ticket.description),
                                    },
                                    ...ticket.messages.map((msg: any): SlackChatMessage => ({
                                        id: msg.id,
                                        role: msg.isSupport ? "support" : "customer",
                                        author: msg.isSupport ? "You" : ticket.name,
                                        createdAt: msg.createdAt,
                                        content: renderMarkdown(msg.content),
                                    })),
                                ]}
                            />
                            <div ref={messagesEndRef} />
                        </div>
                        <div className="border-t border-border p-3">
                            <div className="rounded-xl border border-border bg-white focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-500">
                                <Textarea
                                    placeholder={`Reply to ${ticket.name}. Markdown is supported.`}
                                    value={reply}
                                    onChange={(e) => setReply(e.target.value)}
                                    rows={3}
                                    className="resize-none border-0 shadow-none focus-visible:ring-0"
                                    aria-label="Reply"
                                />
                                <div className="flex items-center justify-between gap-3 border-t border-border px-3 py-2">
                                    <p className="text-xs text-muted-foreground">The visitor is notified by email.</p>
                                    <Button size="sm" onClick={sendReply} disabled={!reply.trim() || sending}>
                                        {sending ? "Sending…" : "Send reply"}
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </section>

                    <aside className="overflow-y-auto">
                        <Panel title="Ticket details">
                            <div className="flex items-center gap-3 pb-4">
                                <Avatar name={ticket.name} className="h-10 w-10" />
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-semibold">{ticket.name}</p>
                                    <a href={`mailto:${ticket.email}`} className="block truncate text-xs text-blue-700 hover:underline">
                                        {ticket.email}
                                    </a>
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-3 border-t border-border pt-4">
                                <Field label="Status" htmlFor="ticket-status">
                                    <select
                                        id="ticket-status"
                                        className="native-select"
                                        value={ticket.status}
                                        onChange={(e) => handleStatusChange(e.target.value)}
                                    >
                                        <option value="OPEN">Open</option>
                                        <option value="IN_PROGRESS">In progress</option>
                                        <option value="CLOSED">Closed</option>
                                    </select>
                                </Field>
                                <Field label="Priority" htmlFor="ticket-priority">
                                    <select
                                        id="ticket-priority"
                                        className="native-select"
                                        value={ticket.priority}
                                        onChange={(e) => handlePriorityChange(e.target.value)}
                                    >
                                        <option value="LOW">Low</option>
                                        <option value="MEDIUM">Medium</option>
                                        <option value="HIGH">High</option>
                                        <option value="URGENT">Urgent</option>
                                    </select>
                                </Field>
                            </div>
                            <div className="mt-4 border-t border-border pt-4">
                            <DetailList
                                items={[
                                    ...(ticket.department ? [{ label: "Department", value: ticket.department }] : []),
                                    { label: "Created", value: format(new Date(ticket.createdAt), "MMM d, yyyy") },
                                    { label: "Messages", value: String(ticket.messages?.length ?? 0) },
                                ]}
                            />
                            </div>
                        </Panel>
                    </aside>
                </div>
            </DashboardLayout>
        </PremiumProtection>
    );
}
