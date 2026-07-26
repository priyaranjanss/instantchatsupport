"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Ticket, Search, MessageSquare, Clock, User, ArrowLeft } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import DashboardLayout from "@/components/dashboard-layout";
import { PremiumProtection } from "@/components/route-protection";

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
                `/api/chatbots/${chatbotId}/tickets?status=${statusFilter}`, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
            );
            if (res.ok) {
                const data = await res.json();
                setTickets(data);
            }
        } catch (error) {
            console.error("Failed to fetch tickets:", error);
        } finally {
            setLoading(false);
        }
    };

    const filteredTickets = tickets.filter((ticket) =>
        ticket.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
        ticket.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        ticket.email.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const getStatusColor = (status: string) => {
        switch (status) {
            case "OPEN": return "bg-blue-500";
            case "IN_PROGRESS": return "bg-yellow-500";
            case "CLOSED": return "bg-gray-500";
            default: return "bg-gray-500";
        }
    };

    return (
        <PremiumProtection>
            <DashboardLayout
                title="Support Tickets"
                description="Manage tickets submitted to this chatbot"
            >
                <div className="space-y-4">
                    <div className="flex items-center gap-4">
                        <Button variant="ghost" size="icon" onClick={() => router.back()}>
                            <ArrowLeft className="h-4 w-4" />
                        </Button>
                        <div>
                            <h2 className="text-lg font-semibold tracking-tight">Tickets</h2>
                            <p className="text-sm text-muted-foreground">
                                Submitted through this chatbot
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap gap-4">
                        <div className="relative min-w-[200px] flex-1">
                            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                placeholder="Search tickets..."
                                className="pl-10"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>
                        <Select value={statusFilter} onValueChange={setStatusFilter}>
                            <SelectTrigger className="w-[180px]">
                                <SelectValue placeholder="Status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="ALL">All Statuses</SelectItem>
                                <SelectItem value="OPEN">Open</SelectItem>
                                <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                                <SelectItem value="CLOSED">Closed</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="divide-y divide-gray-200 border-t border-gray-200">
                        {loading ? (
                            <div className="py-12 text-center">Loading...</div>
                        ) : filteredTickets.length === 0 ? (
                            <div className="py-12 text-center text-muted-foreground">
                                <Ticket className="mx-auto mb-4 h-12 w-12 opacity-50" />
                                <p>No tickets found</p>
                            </div>
                        ) : (
                            filteredTickets.map((ticket) => (
                                <button
                                    key={ticket.id}
                                    type="button"
                                    className="flex w-full flex-col gap-2 py-4 text-left transition-colors hover:bg-black/[0.02]"
                                    onClick={() =>
                                        router.push(
                                            `/dashboard/chatbots/${chatbotId}/tickets/${ticket.id}`
                                        )
                                    }
                                >
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h3 className="text-lg font-semibold">{ticket.subject}</h3>
                                        <Badge className={getStatusColor(ticket.status)}>
                                            {ticket.status}
                                        </Badge>
                                        <Badge variant="outline">{ticket.priority}</Badge>
                                    </div>
                                    <p className="line-clamp-2 text-muted-foreground">
                                        {ticket.description}
                                    </p>
                                    <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                                        <div className="flex items-center gap-1">
                                            <User className="h-4 w-4" />
                                            {ticket.name} ({ticket.email})
                                        </div>
                                        <div className="flex items-center gap-1">
                                            <MessageSquare className="h-4 w-4" />
                                            {ticket._count.messages} messages
                                        </div>
                                        <div className="flex items-center gap-1">
                                            <Clock className="h-4 w-4" />
                                            {formatDistanceToNow(new Date(ticket.createdAt), {
                                                addSuffix: true,
                                            })}
                                        </div>
                                    </div>
                                </button>
                            ))
                        )}
                    </div>
                </div>
            </DashboardLayout>
        </PremiumProtection>
    );
}
