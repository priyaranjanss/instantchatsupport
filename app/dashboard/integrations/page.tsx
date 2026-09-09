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
  Package,
  Code2,
  Globe,
  Share2,
  Zap,
  Search,
  ExternalLink,
  ChevronRight,
  Plus,
  RefreshCw,
  CheckCircle2,
} from "lucide-react";
import { PremiumProtection } from "@/components/route-protection";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { DEFAULT_CHATBOT_PRIMARY_COLOR } from "@/lib/chatbot-defaults";

export default function IntegrationsPage() {
  const router = useRouter();
  const [chatbots, setChatbots] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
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
      }
    } catch (error) {
      console.error("Error fetching chatbots:", error);
    } finally {
      setLoading(false);
    }
  };

  const websiteHost = (url?: string | null) => {
    if (!url) return "No domain linked";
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
        title="Integrations Directory"
        description="Embed chatbots into websites, WordPress, Shopify, webhooks, and custom apps"
      >
        <div className="space-y-4">
          {/* Action Toolbar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-border bg-card shadow-2xs">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                placeholder="Search chatbot integrations by bot name or domain..."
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
              Create New Chatbot
            </Button>
          </div>

          {/* Chatbot Integration Cards Grid */}
          {loading ? (
            <LoadingSpinner icon={Package} label="Loading integrations..." />
          ) : filteredChatbots.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-12 border border-border rounded-xl bg-card text-center">
              <Package className="h-12 w-12 text-muted-foreground/30 mb-3" />
              <h3 className="text-base font-bold text-foreground">No Integration Channels</h3>
              <p className="text-xs text-muted-foreground max-w-sm mt-1 mb-4">
                {chatbots.length === 0
                  ? "Create your first chatbot to access widget embed codes, WordPress plugins, and APIs."
                  : "No chatbots match your search criteria."}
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
                const botColor = chatbot.primaryColor || DEFAULT_CHATBOT_PRIMARY_COLOR;

                return (
                  <div
                    key={chatbot.id}
                    className="group relative overflow-hidden rounded-xl border border-border bg-card p-5 transition-all duration-300 hover:shadow-md hover:border-primary/40 flex flex-col justify-between"
                  >
                    <div>
                      {/* Top Row */}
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

                      {/* Integration Badges */}
                      <div className="space-y-2 mb-4">
                        <span className="text-[10px] font-bold text-muted-foreground uppercase block">Available Integrations</span>
                        <div className="flex flex-wrap gap-1.5">
                          <Badge variant="secondary" className="text-[10px] bg-blue-500/10 text-blue-600 border border-blue-500/20">
                            <Code2 className="h-2.5 w-2.5 mr-1" /> Script Snippet
                          </Badge>
                          <Badge variant="secondary" className="text-[10px] bg-indigo-500/10 text-indigo-600 border border-indigo-500/20">
                            WordPress Plugin
                          </Badge>
                          <Badge variant="secondary" className="text-[10px] bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                            Shopify / Webflow
                          </Badge>
                          <Badge variant="secondary" className="text-[10px] bg-amber-500/10 text-amber-600 border border-amber-500/20">
                            REST Webhooks
                          </Badge>
                        </div>
                      </div>
                    </div>

                    {/* Bottom CTA */}
                    <div className="pt-3 border-t border-border/60 flex items-center justify-between">
                      <span className="text-[11px] text-muted-foreground font-medium">Embed Code Ready</span>
                      <Button
                        asChild
                        size="sm"
                        className="bg-primary hover:bg-primary/90 text-xs font-bold h-8"
                      >
                        <Link href={`/dashboard/integrations/${chatbot.id}`}>
                          <Package className="h-3.5 w-3.5 mr-1.5" />
                          Manage Embeds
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