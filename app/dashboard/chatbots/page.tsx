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
import { Plus, Bot, Settings, Eye, AlertCircle, Info, Search, Filter, X, Globe, Loader2 } from "lucide-react";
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
          <DialogContent className="w-[95vw] max-w-lg sm:w-full p-0 gap-0 overflow-hidden rounded-sm border border-border shadow-2xl bg-card">
            <div className="flex items-center gap-3.5 border-b border-border bg-muted/30 px-6 py-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border border-primary/20 bg-primary/10 text-primary">
                <Bot className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0 pr-6">
                <DialogTitle className="text-base font-bold text-foreground tracking-tight">
                  Create New Chatbot
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  Configure your AI chatbot assistant and integrate it into your site
                </DialogDescription>
              </div>
            </div>

            <form onSubmit={handleCreate} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="name" className="text-xs font-semibold text-foreground flex items-center justify-between">
                  <span>Chatbot Name <span className="text-destructive">*</span></span>
                </Label>
                <div className="relative">
                  <Input
                    id="name"
                    placeholder="e.g., Customer Support Bot"
                    value={newChatbotName}
                    onChange={(e) => setNewChatbotName(e.target.value)}
                    required
                    className="h-10 text-xs rounded-sm bg-background border-input focus:ring-1 focus:ring-primary pl-9"
                  />
                  <Bot className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/60" />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="website" className="text-xs font-semibold text-foreground flex items-center justify-between">
                  <span>Website URL</span>
                  <span className="text-[10px] font-normal text-muted-foreground">Optional</span>
                </Label>
                <div className="relative">
                  <Input
                    id="website"
                    type="url"
                    placeholder="https://example.com"
                    value={newChatbotWebsite}
                    onChange={(e) => setNewChatbotWebsite(e.target.value)}
                    className="h-10 text-xs rounded-sm bg-background border-input focus:ring-1 focus:ring-primary pl-9"
                  />
                  <Globe className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/60" />
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Specify which domain this chatbot will be deployed on
                </p>
              </div>

              {error && (
                <Alert variant="destructive" className="rounded-sm text-xs py-2.5">
                  <AlertCircle className="h-4 w-4" />
                  <div>
                    <AlertDescription className="font-semibold text-xs">
                      {error}
                    </AlertDescription>
                    {limitInfo && (
                      <div className="mt-1.5 space-y-0.5 text-[11px]">
                        <p>
                          Current usage: {limitInfo.currentCount} /{" "}
                          {limitInfo.maxAllowed === -1
                            ? "Unlimited"
                            : limitInfo.maxAllowed}
                        </p>
                        <p>Plan: {limitInfo.plan}</p>
                        {limitInfo.maxAllowed !== -1 && (
                          <p className="opacity-80 pt-0.5">
                            Upgrade your plan to create additional chatbots.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </Alert>
              )}

              {limitInfo && limitInfo.maxAllowed !== -1 && (
                <div className="flex items-start gap-2.5 rounded-sm border border-primary/20 bg-primary/5 p-3 text-xs">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-primary text-xs">Plan Quota Info</p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {limitInfo.currentCount} / {limitInfo.maxAllowed} chatbots created.
                    </p>
                    <Link
                      href="/plans"
                      className="mt-1 inline-flex items-center text-xs font-semibold text-primary hover:underline"
                    >
                      Upgrade Plan &rarr;
                    </Link>
                  </div>
                </div>
              )}

              <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-border">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setOpen(false)}
                  className="rounded-sm h-9 px-4 text-xs font-medium"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="rounded-sm h-9 px-5 text-xs font-semibold bg-primary hover:bg-[#2D4FD6] text-white shadow-sm"
                  disabled={creating}
                >
                  {creating ? (
                    <>
                      <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <Plus className="mr-1.5 h-3.5 w-3.5" />
                      Create Chatbot
                    </>
                  )}
                </Button>
              </div>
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
            ) : filteredChatbots.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-12 border border-border rounded-xl bg-card text-center min-h-[320px]">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 border border-primary/20 text-primary mb-3">
                  <Bot className="h-7 w-7" />
                </div>
                <h3 className="text-base font-bold text-foreground">
                  {chatbots.length === 0 ? "No Chatbots Created Yet" : "No Chatbots Found"}
                </h3>
                <p className="text-xs text-muted-foreground max-w-md mt-1 mb-5 leading-relaxed">
                  {chatbots.length === 0
                    ? "Create your first AI chatbot to start training knowledge, handling customer inquiries, and routing live support tickets automatically."
                    : "No chatbots match your current search term or status filter settings."}
                </p>
                {chatbots.length === 0 ? (
                  <DialogTrigger asChild>
                    <Button className="bg-primary hover:bg-primary/90 text-xs font-bold px-4 h-9 shadow-sm">
                      <Plus className="mr-1.5 h-4 w-4" /> Create Your First Chatbot
                    </Button>
                  </DialogTrigger>
                ) : (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSearchQuery("");
                      setStatusFilter("all");
                    }}
                    className="text-xs font-bold h-9"
                  >
                    Reset Filters
                  </Button>
                )}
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