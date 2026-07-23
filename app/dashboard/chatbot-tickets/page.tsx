"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Ticket, Search, Filter, MessageSquare, Clock, User, ArrowLeft, Bot, HelpCircle } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

export default function GlobalChatbotTicketsPage() {
    const router = useRouter();
    const [tickets, setTickets] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [chatbotFilter, setChatbotFilter] = useState("ALL");
    const [chatbots, setChatbots] = useState<any[]>([]);

    useEffect(() => {
        fetchTickets();
        fetchChatbots();
    }, []);

    const fetchTickets = async () => {
        try {
            setLoading(true);
            const token = localStorage.getItem("token");
            if (!token) return;

            const res = await fetch("/api/chatbot-tickets", {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });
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

    const fetchChatbots = async () => {
        try {
            const token = localStorage.getItem("token");
            if (!token) return;

            const res = await fetch("/api/chatbots", {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });
            if (res.ok) {
                const data = await res.json();
                setChatbots(data);
            }
        } catch (error) {
            console.error("Failed to fetch chatbots:", error);
        }
    };

    const filteredTickets = tickets.filter((ticket) => {
        const matchesSearch =
            ticket.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
            ticket.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            ticket.email.toLowerCase().includes(searchQuery.toLowerCase());

        const matchesStatus = statusFilter === "ALL" || ticket.status === statusFilter;
        const matchesChatbot = chatbotFilter === "ALL" || ticket.chatbotId === chatbotFilter;

        return matchesSearch && matchesStatus && matchesChatbot;
    });

    const getStatusColor = (status: string) => {
        switch (status) {
            case "OPEN": return "bg-blue-500";
            case "IN_PROGRESS": return "bg-yellow-500";
            case "CLOSED": return "bg-gray-500";
            default: return "bg-gray-500";
        }
    };

    return (
        <DashboardLayout>
            <div className="space-y-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-size-page-title">Chatbot Tickets</h1>
                        <p className="text-muted-foreground">Manage tickets from all your chatbots</p>
                    </div>
                </div>

                <Card>
                    <CardContent className="p-4">
                        <div className="flex flex-col sm:flex-row gap-4">
                            <div className="flex-1 relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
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
                            <Select value={chatbotFilter} onValueChange={setChatbotFilter}>
                                <SelectTrigger className="w-[200px]">
                                    <SelectValue placeholder="All Chatbots" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="ALL">All Chatbots</SelectItem>
                                    {chatbots.map(bot => (
                                        <SelectItem key={bot.id} value={bot.id}>{bot.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </CardContent>
                </Card>

                <div className="space-y-4">
                    {loading ? (
                        <div className="text-center py-12">
                            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                            <p className="text-muted-foreground">Loading tickets...</p>
                        </div>
                    ) : filteredTickets.length === 0 ? (
                        <Card>
                            <CardContent className="p-12 text-center text-muted-foreground">
                                <Ticket className="h-12 w-12 mx-auto mb-4 opacity-50" />
                                <p>No tickets found</p>
                            </CardContent>
                        </Card>
                    ) : (
                        filteredTickets.map((ticket) => (
                            <Card
                                key={ticket.id}
                                className="hover:shadow-md transition-shadow cursor-pointer border-l-4 border-l-primary"
                                onClick={() => router.push(`/dashboard/chatbots/${ticket.chatbotId}/tickets/${ticket.id}`)}
                            >
                                <CardContent className="p-6">
                                    <div className="flex justify-between items-start">
                                        <div className="space-y-2 w-full">
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-2">
                                                    <Badge variant="outline" className="flex items-center gap-1">
                                                        <Bot className="h-3 w-3" />
                                                        {ticket.chatbot.name}
                                                    </Badge>
                                                    <span className="text-xs text-muted-foreground">
                                                        {formatDistanceToNow(new Date(ticket.createdAt), { addSuffix: true })}
                                                    </span>
                                                </div>
                                                <Badge className={getStatusColor(ticket.status)}>
                                                    {ticket.status}
                                                </Badge>
                                            </div>

                                            <div>
                                                <h3 className="font-semibold text-lg">{ticket.subject}</h3>
                                                <p className="text-muted-foreground line-clamp-1 text-sm mt-1">
                                                    {ticket.description}
                                                </p>
                                            </div>

                                            <div className="flex items-center gap-4 text-sm text-muted-foreground pt-2">
                                                <div className="flex items-center gap-1">
                                                    <User className="h-3 w-3" />
                                                    {ticket.name}
                                                </div>
                                                <div className="flex items-center gap-1">
                                                    <MessageSquare className="h-3 w-3" />
                                                    {ticket._count.messages} messages
                                                </div>
                                                <Badge variant="secondary" className="text-xs">
                                                    {ticket.priority}
                                                </Badge>
                                            </div>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        ))
                    )}
                </div>
            </div>
        </DashboardLayout>
    );
}
