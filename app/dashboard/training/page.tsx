"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Bot, CircleDashed, FileText, Type } from "lucide-react";
import DashboardLayout from "@/components/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import {
  EmptyState,
  LoadingRows,
  Panel,
  SearchField,
  StatStrip,
  StatusBadge,
  Toolbar,
  formatNumber,
} from "@/components/console/page";
import { PremiumProtection } from "@/components/route-protection";

export default function TrainingPage() {
  const router = useRouter();
  const [chatbots, setChatbots] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [knowledgeCounts, setKnowledgeCounts] = useState<Record<string, number>>({});
  const [knowledgeWordCounts, setKnowledgeWordCounts] = useState<Record<string, number>>({});
  const [countsReady, setCountsReady] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    fetchChatbots();
    const refresh = () => {
      if (document.visibilityState === "visible") fetchChatbots();
    };
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  const fetchChatbots = async () => {
    try {
      const res = await fetch("/api/chatbots");

      if (res.ok) {
        const data = await res.json();
        setChatbots(data);
      }
      const totalsRes = await fetch("/api/knowledge/overview", { cache: "no-store" });
      if (totalsRes.ok) {
        const totals = await totalsRes.json();
        const counts: Record<string, number> = {};
        const words: Record<string, number> = {};
        Object.entries(totals as Record<string, { sources?: number; words?: number }>).forEach(([id, row]) => {
          counts[id] = row.sources ?? 0;
          words[id] = row.words ?? 0;
        });
        setKnowledgeCounts(counts);
        setKnowledgeWordCounts(words);
      }
      setCountsReady(true);
    } catch (error) {
      console.error("Error fetching chatbots:", error);
      setCountsReady(true);
    } finally {
      setLoading(false);
    }
  };

  const websiteHost = (url?: string | null) => {
    if (!url) return "Any domain";
    try {
      return new URL(url).hostname;
    } catch {
      return url;
    }
  };

  const filteredChatbots = chatbots.filter(
    (chatbot) =>
      chatbot.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (chatbot.websiteUrl && chatbot.websiteUrl.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const totalSources = chatbots.reduce((sum, bot) => sum + (knowledgeCounts[bot.id] ?? 0), 0);
  const totalWords = chatbots.reduce((sum, bot) => sum + (knowledgeWordCounts[bot.id] ?? 0), 0);
  const untrained = chatbots.filter((bot) => (knowledgeCounts[bot.id] ?? 0) === 0).length;

  return (
    <PremiumProtection>
      <DashboardLayout
        title="Knowledge base"
        description="Pick a chatbot to manage the documents, FAQs and pages it answers from."
      >
        <StatStrip
          loading={loading || !countsReady}
          items={[
            { label: "Chatbots", value: formatNumber(chatbots.length), icon: Bot },
            { label: "Sources", value: formatNumber(totalSources), hint: "Documents, FAQs and pages", icon: FileText },
            { label: "Words indexed", value: formatNumber(totalWords), icon: Type },
            {
              label: "Without content",
              value: formatNumber(untrained),
              hint: untrained ? "These chatbots can't answer yet" : "Every chatbot has knowledge",
              icon: CircleDashed,
            },
          ]}
        />

        <Toolbar>
          <SearchField value={searchQuery} onChange={setSearchQuery} placeholder="Search chatbots" />
        </Toolbar>

        <Panel flush>
          {loading ? (
            <LoadingRows rows={3} />
          ) : filteredChatbots.length === 0 ? (
            <EmptyState
              title={chatbots.length === 0 ? "No chatbots yet" : "No chatbots match"}
              description={
                chatbots.length === 0
                  ? "Create a chatbot first, then add knowledge for it to answer from."
                  : "Try a different search."
              }
              action={
                chatbots.length === 0 ? (
                  <Button onClick={() => router.push("/dashboard/chatbots")}>Create chatbot</Button>
                ) : undefined
              }
            />
          ) : (
            <Table>
              <THead>
                <tr>
                  <TH>Chatbot</TH>
                  <TH className="text-right">Sources</TH>
                  <TH className="text-right">Words indexed</TH>
                  <TH>Status</TH>
                  <TH className="text-right">
                    <span className="sr-only">Actions</span>
                  </TH>
                </tr>
              </THead>
              <TBody>
                {filteredChatbots.map((chatbot) => (
                  <TR key={chatbot.id} className="cursor-pointer" onClick={() => router.push(`/dashboard/training/${chatbot.id}`)}>
                    <TD>
                      <div className="flex items-center gap-3">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-muted text-sm font-semibold text-muted-foreground">
                          {chatbot.name.trim().charAt(0).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-medium">{chatbot.name}</p>
                          <p className="truncate text-xs text-muted-foreground">{websiteHost(chatbot.websiteUrl)}</p>
                        </div>
                      </div>
                    </TD>
                    <TD className="text-right tabular-nums">{countsReady ? formatNumber(knowledgeCounts[chatbot.id] ?? 0) : "—"}</TD>
                    <TD className="text-right tabular-nums">{countsReady ? formatNumber(knowledgeWordCounts[chatbot.id] ?? 0) : "—"}</TD>
                    <TD>
                      {!countsReady ? (
                        <StatusBadge status="PENDING" label="Loading" />
                      ) : (knowledgeCounts[chatbot.id] ?? 0) > 0 ? (
                        <StatusBadge status="ACTIVE" label="Trained" />
                      ) : (
                        <StatusBadge status="PENDING" label="No content" />
                      )}
                    </TD>
                    <TD className="text-right">
                      <Button asChild variant="outline" size="sm">
                        <Link href={`/dashboard/training/${chatbot.id}`} onClick={(e) => e.stopPropagation()}>
                          Manage
                        </Link>
                      </Button>
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </Panel>
      </DashboardLayout>
    </PremiumProtection>
  );
}
