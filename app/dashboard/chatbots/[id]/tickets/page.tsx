"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import {
  EmptyState,
  LoadingRows,
  Panel,
  SearchField,
  Segmented,
  Toolbar,
} from "@/components/console/page";
import { TicketTable } from "@/components/console/ticket-table";
import DashboardLayout from "@/components/dashboard-layout";
import { PremiumProtection } from "@/components/route-protection";

export default function ChatbotTicketsPage() {
  const params = useParams();
  const chatbotId = params.id as string;

  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  useEffect(() => {
    fetchTickets();
  }, [chatbotId]);

  const fetchTickets = async () => {
    try {
      setLoading(true);
      const res = await fetch(
        `/api/chatbots/${chatbotId}/tickets?status=ALL`
      );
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

  const filteredTickets = tickets.filter(
    (ticket) =>
      (statusFilter === "ALL" || ticket.status === statusFilter) &&
      (ticket.subject?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        ticket.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        ticket.email?.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const openCount = tickets.filter((t) => t.status === "OPEN").length;
  const inProgressCount = tickets.filter((t) => t.status === "IN_PROGRESS").length;
  const closedCount = tickets.filter((t) => t.status === "CLOSED").length;

  return (
    <PremiumProtection>
      <DashboardLayout
        title="Tickets"
        backHref={`/dashboard/chatbots/${chatbotId}`}
        description="Requests visitors escalated through this chatbot."
      >
        <Toolbar>
          <SearchField value={searchQuery} onChange={setSearchQuery} placeholder="Search subject, name or email" className="sm:w-72" />
          <Segmented
            label="Status"
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: "ALL", label: "All", count: tickets.length },
              { value: "OPEN", label: "Open", count: openCount },
              { value: "IN_PROGRESS", label: "In progress", count: inProgressCount },
              { value: "CLOSED", label: "Closed", count: closedCount },
            ]}
          />
        </Toolbar>

        <Panel flush>
          {loading ? (
            <LoadingRows rows={4} />
          ) : filteredTickets.length === 0 ? (
            <EmptyState
              title={tickets.length === 0 ? "No tickets for this chatbot" : "No tickets match"}
              description={tickets.length === 0 ? "Escalated visitor requests will appear here." : "Try a different search."}
            />
          ) : (
            <TicketTable tickets={filteredTickets.map((t) => ({ ...t, chatbotId: t.chatbotId || chatbotId }))} showChatbot={false} />
          )}
        </Panel>
      </DashboardLayout>
    </PremiumProtection>
  );
}
