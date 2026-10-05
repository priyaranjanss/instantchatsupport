"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import DashboardLayout from "@/components/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Bot,
  BookOpen,
  Plus,
  Search,
  Brain,
  FileText,
  CheckCircle2,
  ExternalLink,
  ChevronRight,
  Sparkles,
  RefreshCw,
  Layers,
  Loader2,
} from "lucide-react";
import { PremiumProtection } from "@/components/route-protection";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { DEFAULT_CHATBOT_PRIMARY_COLOR } from "@/lib/chatbot-defaults";

export default function TrainingPage() {
  const router = useRouter();
  const [chatbots, setChatbots] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [knowledgeCounts, setKnowledgeCounts] = useState<Record<string, number>>({});
  const [knowledgeWordCounts, setKnowledgeWordCounts] = useState<Record<string, number>>({});
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    fetchChatbots();
  }, []);

  const fetchChatbots = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("/api/chatbots", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        const data = await res.json();
        setChatbots(data);
        data.forEach((chatbot: any) => {
          fetchKnowledgeDetails(chatbot.id);
        });
      }
    } catch (error) {
      console.error("Error fetching chatbots:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchKnowledgeDetails = async (chatbotId: string) => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`/api/chatbots/${chatbotId}/knowledge`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        const data = await res.json();
        const entries = Array.isArray(data) ? data : [];
        setKnowledgeCounts((prev) => ({ ...prev, [chatbotId]: entries.length }));
        const totalWords = entries.reduce(
          (sum: number, entry: any) => sum + (entry.content ? entry.content.split(/\s+/).length : 0),
          0
        );
        setKnowledgeWordCounts((prev) => ({ ...prev, [chatbotId]: totalWords }));
      }
    } catch (error) {
      console.error(`Error fetching knowledge for ${chatbotId}:`, error);
    }
  };

  const websiteHost = (url?: string | null) => {
    if (!url) return "No website domain linked";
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

  return (
    <PremiumProtection>
      <DashboardLayout
        title="Knowledge Base & AI Training"
        description="Manage AI training datasets, FAQs, documents, and knowledge for your chatbots"
      >
        <div className="space-y-4">
          {/* Action Toolbar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3.5 rounded-sm border border-border bg-card shadow-2xs">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                placeholder="Search knowledge bases by bot name or website..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-9 text-xs"
              />
            </div>

            <Button
              onClick={() => router.push("/dashboard/chatbots")}
              className="h-9 bg-primary hover:bg-primary/90 text-xs font-bold shrink-0"
            >
              <Plus className="h-4 w-4 mr-1.5" />
              New Chatbot Knowledge Base
            </Button>
          </div>

          {/* Chatbot Cards Grid */}
          {loading ? (
            <div className="flex items-center justify-center p-12 border border-border rounded-sm bg-card text-xs text-muted-foreground gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
              <span>Loading Knowledge Bases...</span>
            </div>
          ) : filteredChatbots.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-12 border border-border rounded-sm bg-card text-center">
              <Brain className="h-12 w-12 text-muted-foreground/30 mb-3" />
              <h3 className="text-base font-bold text-foreground">No Knowledge Bases Found</h3>
              <p className="text-xs text-muted-foreground max-w-sm mt-1 mb-4">
                {chatbots.length === 0
                  ? "Create your first chatbot to start training it with custom FAQs and knowledge."
                  : "No knowledge bases match your current search query."}
              </p>
              {chatbots.length === 0 && (
                <Button onClick={() => router.push("/dashboard/chatbots")} className="bg-primary text-xs font-bold">
                  <Bot className="h-4 w-4 mr-1.5" /> Create Chatbot
                </Button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredChatbots.map((chatbot) => {
                const entriesCount = knowledgeCounts[chatbot.id] ?? 0;
                const wordsCount = knowledgeWordCounts[chatbot.id] ?? 0;
                const botColor = chatbot.primaryColor || DEFAULT_CHATBOT_PRIMARY_COLOR;

                return (
                  <div
                    key={chatbot.id}
                    className="group relative overflow-hidden rounded-sm border border-border bg-card p-5 transition-all duration-300 hover:shadow-md hover:border-primary/40 flex flex-col justify-between"
                  >
                    <div>
                      {/* Top Header Row */}
                      <div className="flex items-start justify-between gap-3 mb-4">
                        <div className="flex items-center gap-3">
                          <div
                            className="h-11 w-11 rounded-xl flex items-center justify-center text-white font-bold shrink-0 shadow-xs"
                            style={{ backgroundColor: botColor }}
                          >
                            <Bot className="h-6 w-6" />
                          </div>
                          <div>
                            <h3 className="font-bold text-base text-foreground group-hover:text-primary transition-colors">
                              {chatbot.name}
                            </h3>
                            <span className="text-xs text-muted-foreground flex items-center gap-1">
                              <ExternalLink className="h-3 w-3 shrink-0" />
                              <span className="truncate max-w-[180px]">{websiteHost(chatbot.websiteUrl)}</span>
                            </span>
                          </div>
                        </div>

                        <Badge
                          variant="outline"
                          className={`font-semibold text-[10px] px-2 py-0.5 ${
                            chatbot.isActive
                              ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/30"
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {chatbot.isActive ? "ACTIVE" : "INACTIVE"}
                        </Badge>
                      </div>

                      {/* Stat Metrics Row */}
                      <div className="grid grid-cols-2 gap-2.5 p-3 rounded-lg bg-muted/40 border border-border/80 mb-4 text-xs">
                        <div>
                          <span className="text-[10px] font-bold text-muted-foreground uppercase">Entries</span>
                          <div className="font-black text-foreground text-sm mt-0.5 flex items-center gap-1">
                            <FileText className="h-3.5 w-3.5 text-primary" />
                            {entriesCount} FAQs
                          </div>
                        </div>
                        <div>
                          <span className="text-[10px] font-bold text-muted-foreground uppercase">Trained Words</span>
                          <div className="font-black text-foreground text-sm mt-0.5 flex items-center gap-1">
                            <BookOpen className="h-3.5 w-3.5 text-emerald-500" />
                            {wordsCount.toLocaleString()}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Bottom CTA */}
                    <div className="pt-3 border-t border-border/60 flex items-center justify-between">
                      <span className="text-[11px] text-muted-foreground font-medium">
                        {entriesCount > 0 ? "Ready for responses" : "Needs training data"}
                      </span>
                      <Button
                        asChild
                        size="sm"
                        className="bg-primary hover:bg-primary/90 text-xs font-bold h-8"
                      >
                        <Link href={`/dashboard/training/${chatbot.id}`}>
                          <BookOpen className="h-3.5 w-3.5 mr-1.5" />
                          Manage Base
                          <ChevronRight className="h-3.5 w-3.5 ml-1" />
                        </Link>
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </DashboardLayout>
    </PremiumProtection>
  );
}
