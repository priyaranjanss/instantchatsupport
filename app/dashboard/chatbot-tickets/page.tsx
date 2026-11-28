"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import DashboardLayout from "@/components/dashboard-layout";
import { Button } from "@/components/ui/button";
import {
  EmptyState,
  LoadingRows,
  Panel,
  SearchField,
  Segmented,
  Toolbar,
} from "@/components/console/page";
import { TicketTable } from "@/components/console/ticket-table";
import { PremiumProtection } from "@/components/route-protection";

export default function GlobalChatbotTicketsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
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

  const requestedTicketId = searchParams.get("id");
  useEffect(() => {
    if (!requestedTicketId) return;
    let cancelled = false;
    // One ticket lookup, not the full list. The list used to block the redirect.
    fetch(`/api/chatbot-tickets?id=${encodeURIComponent(requestedTicketId)}`)
      .then((response) => (response.ok ? response.json() : null))
      .then((ticket) => {
        if (!cancelled && ticket?.chatbotId && ticket?.id) {
          router.replace(`/dashboard/chatbots/${ticket.chatbotId}/tickets/${ticket.id}`);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [requestedTicketId, router]);

  const fetchTickets = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/chatbot-tickets");
      if (res.ok) {
        const data = await res.json();
        setTickets(Array.isArray(data) ? data : []);
      }
    } catch (error) {
      console.error("Failed to fetch tickets:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchChatbots = async () => {
    try {
      const res = await fetch("/api/chatbots");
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
      ticket.subject?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ticket.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ticket.email?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = statusFilter === "ALL" || ticket.status === statusFilter;
    const matchesChatbot = chatbotFilter === "ALL" || ticket.chatbotId === chatbotFilter;

    return matchesSearch && matchesStatus && matchesChatbot;
  });

  const totalTickets = tickets.length;
  const openCount = tickets.filter((t) => t.status === "OPEN").length;
  const inProgressCount = tickets.filter((t) => t.status === "IN_PROGRESS").length;
  const closedCount = tickets.filter((t) => t.status === "CLOSED").length;

  return (
    <PremiumProtection>
      <DashboardLayout
        title="Visitor tickets"
        description="Requests your website visitors escalated from the chat widget or ticket form."
        actions={
          <Button variant="outline" onClick={fetchTickets} disabled={loading}>
            Refresh
          </Button>
        }
      >
        <Toolbar>
          <SearchField value={searchQuery} onChange={setSearchQuery} placeholder="Search subject, name or email" className="sm:w-72" />
          <Segmented
            label="Status"
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: "ALL", label: "All", count: totalTickets },
              { value: "OPEN", label: "Open", count: openCount },
              { value: "IN_PROGRESS", label: "In progress", count: inProgressCount },
              { value: "CLOSED", label: "Closed", count: closedCount },
            ]}
          />
          <select
            aria-label="Chatbot"
            value={chatbotFilter}
            onChange={(e) => setChatbotFilter(e.target.value)}
            className="native-select w-auto min-w-[160px]"
          >
            <option value="ALL">All chatbots</option>
            {chatbots.map((bot) => (
              <option key={bot.id} value={bot.id}>
                {bot.name}
              </option>
            ))}
          </select>
        </Toolbar>

        <Panel flush>
          {loading ? (
            <LoadingRows rows={4} />
          ) : filteredTickets.length === 0 ? (
            <EmptyState
              title={tickets.length === 0 ? "No visitor tickets yet" : "No tickets match"}
              description={
                tickets.length === 0
                  ? "When a visitor asks for human help or uses your ticket form, it shows up here."
                  : "Try a different search or filter."
              }
            />
          ) : (
            <TicketTable tickets={filteredTickets} />
          )}
        </Panel>
      </DashboardLayout>
    </PremiumProtection>
  );
}
