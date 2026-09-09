"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import DashboardLayout from "@/components/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Bot, Settings, Eye, AlertCircle, Info, Search, Filter, X } from "lucide-react";
import { PremiumProtection } from "@/components/route-protection";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  DEFAULT_CHATBOT_APPEARANCE,
  DEFAULT_CHATBOT_PRIMARY_COLOR,
} from "@/lib/chatbot-defaults";
import { useRequireSubscription } from "@/components/subscription-context";
import { requestJson } from "@/lib/api-errors";

export default function ChatbotsPage() {
  const [chatbots, setChatbots] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [newChatbotName, setNewChatbotName] = useState("");
  const [newChatbotWebsite, setNewChatbotWebsite] = useState("");
  const [creating, setCreating] = useState(false);
  const [previewChatbot, setPreviewChatbot] = useState<string | null>(null);
  const [previewSettings, setPreviewSettings] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [limitInfo, setLimitInfo] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const { guardAction } = useRequireSubscription();

  useEffect(() => {
    fetchChatbots();
  }, []);

  const fetchChatbots = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("/api/chatbots", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();

      if (res.ok && Array.isArray(data)) {
        setChatbots(data);
      } else {
        console.error("Chatbots fetch error:", data);
        setChatbots([]);
      }
    } catch (error) {
      console.error("Chatbots fetch error:", error);
      setChatbots([]);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();

    await guardAction(async () => {
      if (!newChatbotName.trim()) return;

      setCreating(true);
      setError(null);
      setLimitInfo(null);

      const token = localStorage.getItem("token");
      const { data, error: apiError } = await requestJson<{
        limitInfo?: typeof limitInfo;
      }>(
        "/api/chatbots",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            name: newChatbotName,
            websiteUrl: newChatbotWebsite.trim() || null,
          }),
        },
        "Failed to create chatbot"
      );

      if (apiError) {
        setError(apiError);
        if (data?.limitInfo) setLimitInfo(data.limitInfo);
      } else {
        setNewChatbotName("");
        setNewChatbotWebsite("");
        setOpen(false);
        setError(null);
        setLimitInfo(null);
        fetchChatbots();
      }
      setCreating(false);
    });
  };

  const handlePreview = async (chatbot: any) => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`/api/chatbots/${chatbot.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();

      const settings = {
        ...DEFAULT_CHATBOT_APPEARANCE,
        ...(data.appearanceSettings || {}),
        primaryColor: data.primaryColor || DEFAULT_CHATBOT_PRIMARY_COLOR,
        position: data.position || DEFAULT_CHATBOT_APPEARANCE.position,
        welcomeMessage: data.welcomeMessage,
        name: data.name,
      };

      setPreviewSettings(settings);
      setPreviewChatbot(chatbot.id);
    } catch (error) {
      console.error("Preview error:", error);
    }
  };

  const websiteHost = (url?: string | null) => {
    if (!url) return "—";
    try {
      return new URL(url).hostname;
    } catch {
      return url;
    }
  };

  const filteredChatbots = chatbots.filter((chatbot) => {
    const matchesSearch = 
      chatbot.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      chatbot.websiteUrl?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = 
      statusFilter === "all" ||
      (statusFilter === "active" && chatbot.isActive) ||
      (statusFilter === "inactive" && !chatbot.isActive);

    return matchesSearch && matchesStatus;
  });

  return (
    <PremiumProtection>
      <DashboardLayout
        title="My Chatbots"
        description="Create, manage, and configure your AI chatbots"
      >
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className="w-[95vw] max-w-md sm:w-full">
            <DialogHeader>
              <DialogTitle>Create New Chatbot</DialogTitle>
              <DialogDescription>
                Create a new chatbot and add it to your website
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="name" className="text-sm font-semibold">
                  Chatbot Name
                </Label>
                <Input
                  id="name"
                  placeholder="e.g., Customer Support Bot"
                  value={newChatbotName}
                  onChange={(e) => setNewChatbotName(e.target.value)}
                  required
                  className="h-11"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="website" className="text-sm font-semibold">
                  Website URL
                </Label>
                <Input
                  id="website"
                  type="url"
                  placeholder="https://example.com"
                  value={newChatbotWebsite}
                  onChange={(e) => setNewChatbotWebsite(e.target.value)}
                  className="h-11"
                />
                <p className="text-xs text-muted-foreground">
                  Specify which website this chatbot is for
                </p>
              </div>

              {error && (
                <Alert variant="destructive">
                  <AlertCircle />
                  <div>
                    <AlertDescription className="font-semibold">
                      {error}
                    </AlertDescription>
                    {limitInfo && (
                      <div className="mt-2 space-y-1 text-sm">
                        <p>
                          Current: {limitInfo.currentCount} /{" "}
                          {limitInfo.maxAllowed === -1
                            ? "Unlimited"
                            : limitInfo.maxAllowed}
                        </p>
                        <p className="text-xs">Plan: {limitInfo.plan}</p>
                        {limitInfo.maxAllowed !== -1 && (
                          <p className="text-xs opacity-80">
                            Upgrade your plan for more chatbots.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </Alert>
              )}

              {limitInfo && limitInfo.maxAllowed !== -1 && (
                <div className="flex items-start gap-2 rounded-md border border-primary/20 bg-primary/5 p-3">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <div className="text-sm">
                    <p className="font-medium text-primary">Limit Info</p>
                    <p className="mt-1 text-muted-foreground">
                      {limitInfo.currentCount} / {limitInfo.maxAllowed}{" "}
                      chatbots used.
                    </p>
                    <Link
                      href="/plans"
                      className="mt-1 inline-block text-xs font-medium text-primary hover:underline"
                    >
                      Upgrade Plan →
                    </Link>
                  </div>
                </div>
              )}

              <Button
                type="submit"
                className="h-11 w-full font-semibold"
                disabled={creating}
              >
                {creating ? "Creating..." : "Create"}
              </Button>
            </form>
          </DialogContent>
          <div className="space-y-4">
            {/* Filter & Toolbar Card */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-border bg-card shadow-2xs">
              <div className="flex items-center gap-2">
                <Badge
                  variant="outline"
                  onClick={() => setStatusFilter("all")}
                  className={`h-8 px-3 text-xs font-bold cursor-pointer transition-colors ${
                    statusFilter === "all"
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-muted/50 text-muted-foreground hover:bg-muted"
                  }`}
                >
                  All ({chatbots.length})
                </Badge>
                <Badge
                  variant="outline"
                  onClick={() => setStatusFilter("active")}
                  className={`h-8 px-3 text-xs font-bold cursor-pointer transition-colors ${
                    statusFilter === "active"
                      ? "bg-emerald-600 text-white border-emerald-600"
                      : "bg-emerald-500/10 text-emerald-600 border-emerald-500/30 hover:bg-emerald-500/20"
                  }`}
                >
                  Active ({chatbots.filter((c) => c.isActive).length})
                </Badge>
                <Badge
                  variant="outline"
                  onClick={() => setStatusFilter("inactive")}
                  className={`h-8 px-3 text-xs font-bold cursor-pointer transition-colors ${
                    statusFilter === "inactive"
                      ? "bg-muted text-foreground border-border font-extrabold"
                      : "bg-muted/30 text-muted-foreground hover:bg-muted"
                  }`}
                >
                  Inactive ({chatbots.filter((c) => !c.isActive).length})
                </Badge>
              </div>

              <div className="flex items-center gap-2 flex-1 max-w-md">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    placeholder="Search chatbots..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 h-9 text-xs"
                  />
                </div>

                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-[140px] h-9 text-xs">
                    <SelectValue placeholder="All statuses" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All statuses</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>

                <DialogTrigger asChild>
                  <Button className="h-9 px-3.5 font-bold text-xs shrink-0 bg-primary hover:bg-primary/90">
                    <Plus className="mr-1.5 h-3.5 w-3.5" />
                    New Chatbot
                  </Button>
                </DialogTrigger>
              </div>
            </div>

            {/* Chatbot Grid */}
            {loading ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="h-44 animate-pulse rounded-xl border border-border bg-card p-5" />
                ))}
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredChatbots.map((chatbot) => (
                  <div
                    key={chatbot.id}
                    className="group relative overflow-hidden rounded-xl border border-border bg-card p-5 transition-all duration-300 hover:shadow-md hover:border-primary/40 flex flex-col justify-between"
                  >
                    <div>
                      {/* Bot Icon & Header */}
                      <div className="flex items-start justify-between gap-3 mb-4">
                        <div className="flex items-center gap-3">
                          <div
                            className="flex h-11 w-11 items-center justify-center rounded-xl text-white font-bold shrink-0 shadow-xs"
                            style={{
                              backgroundColor:
                                chatbot.primaryColor || DEFAULT_CHATBOT_PRIMARY_COLOR,
                            }}
                          >
                            <Bot className="h-6 w-6" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <h3 className="truncate font-bold text-base text-foreground group-hover:text-primary transition-colors">
                              {chatbot.name}
                            </h3>
                            <p className="truncate text-xs text-muted-foreground">
                              {websiteHost(chatbot.websiteUrl)}
                            </p>
                          </div>
                        </div>

                        <Badge
                          variant="outline"
                          className={`font-semibold text-[10px] px-2 py-0.5 shrink-0 ${
                            chatbot.isActive
                              ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/30"
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {chatbot.isActive ? "ACTIVE" : "INACTIVE"}
                        </Badge>
                      </div>

                      {/* Stat summary pill */}
                      <div className="p-3 rounded-lg bg-muted/40 border border-border/80 mb-3 text-xs">
                        <span className="text-[10px] font-bold text-muted-foreground uppercase">Activity</span>
                        <div className="font-extrabold text-foreground text-sm mt-0.5">
                          {chatbot._count?.conversations ?? 0} conversations logged
                        </div>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="grid grid-cols-3 gap-2 pt-1">
                      <Link href={`/dashboard/chatbots/${chatbot.id}`}>
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full text-xs h-8 font-semibold border-border hover:bg-muted"
                        >
                          <Settings className="mr-1 h-3.5 w-3.5" />
                          Settings
                        </Button>
                      </Link>
                      <Link href={`/dashboard/chatbots/${chatbot.id}/tickets`}>
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full text-xs h-8 font-semibold border-border hover:bg-muted"
                        >
                          <Eye className="mr-1 h-3.5 w-3.5" />
                          Tickets
                        </Button>
                      </Link>
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full text-xs h-8 font-semibold border-border hover:bg-muted"
                        onClick={() => handlePreview(chatbot)}
                      >
                        <Eye className="mr-1 h-3.5 w-3.5" />
                        Preview
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Dialog>

        {previewChatbot && previewSettings && (
          <div className="fixed bottom-4 right-4 z-50 flex flex-col h-[520px] w-[340px] md:h-[580px] md:w-[380px] lg:bottom-6 lg:right-6 lg:h-[620px] lg:w-[400px] overflow-hidden rounded-2xl border border-border bg-card shadow-2xl transition-all duration-200">
            {/* Header Bar */}
            <div className="flex h-11 items-center justify-between border-b border-border bg-card px-3.5 py-2 shrink-0">
              <div className="flex items-center gap-2 text-xs font-bold text-foreground">
                <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                <span>Chatbot Preview</span>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => {
                  setPreviewChatbot(null);
                  setPreviewSettings(null);
                }}
                className="h-7 w-7 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted"
                aria-label="Close preview"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            {/* Iframe Frame */}
            <div className="relative flex-1 w-full bg-muted/20 overflow-hidden">
              <iframe
                key={previewChatbot}
                id="widget-preview-iframe"
                src={`/widget-preview?chatbotId=${previewChatbot}&settings=${encodeURIComponent(JSON.stringify(previewSettings))}`}
                className="h-full w-full border-0"
                title="Widget Preview"
              />
            </div>
          </div>
        )}
      </DashboardLayout>
    </PremiumProtection>
  );
}