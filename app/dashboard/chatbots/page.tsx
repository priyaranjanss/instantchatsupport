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
import { Plus, Bot, Settings, Eye, AlertCircle, Info, Search, Filter } from "lucide-react";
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
          <div className="space-y-6">
          {/* Search and Filter */}
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between border-b border-gray-200 pb-4">
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="h-9 px-4 bg-gray-50 text-gray-700 border-gray-200 gap-1.5 rounded-md text-sm">
                All
                <span className="font-bold">{chatbots.length}</span>
              </Badge>
              <Badge variant="outline" className="h-9 px-4 bg-green-50 text-green-700 border-green-200 gap-1.5 rounded-md text-sm">
                Active
                <span className="font-bold">{chatbots.filter((c) => c.isActive).length}</span>
              </Badge>
              <Badge variant="outline" className="h-9 px-4 bg-gray-100 text-gray-600 border-gray-200 gap-1.5 rounded-md text-sm">
                Inactive
                <span className="font-bold">{chatbots.filter((c) => !c.isActive).length}</span>
              </Badge>
            </div>
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search chatbots..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-9 pl-10"
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-gray-400" />
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[180px] h-9">
                  <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
              <DialogTrigger asChild>
                <Button className="h-9 px-4 font-semibold">
                  <Plus className="mr-2 h-4 w-4" />
                  New Chatbot
                </Button>
              </DialogTrigger>
            </div>
          </div>

          {/* Chatbot Grid */}
          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="animate-pulse rounded-lg border border-gray-200 bg-white p-5" />
              ))}
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredChatbots.map((chatbot) => (
                <div
                  key={chatbot.id}
                  className="relative rounded-lg border border-gray-200 bg-white p-5 transition-all hover:border-primary/20 hover:shadow-md flex flex-col"
                >

                  {/* Bot Icon & Status */}
                  <div className="flex items-start gap-3 mb-3">
                    <div
                      className="flex h-12 w-12 items-center justify-center rounded-md text-white flex-shrink-0"
                      style={{
                        backgroundColor:
                          chatbot.primaryColor || DEFAULT_CHATBOT_PRIMARY_COLOR,
                      }}
                    >
                      <Bot className="h-6 w-6" />
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <p className="truncate font-semibold text-gray-900 text-sm">
                          {chatbot.name}
                        </p>
                        <div className="flex items-center gap-1.5">
                          <Badge
                            className={
                              chatbot.isActive
                                ? "bg-green-100 text-green-700 border-green-200"
                                : "bg-gray-100 text-gray-500 border-gray-200"
                            }
                          >
                            {chatbot.isActive ? "ACTIVE" : "INACTIVE"}
                          </Badge>
                        </div>
                      </div>
                      <p className="truncate text-xs text-gray-500">
                        {websiteHost(chatbot.websiteUrl)}
                      </p>
                    </div>
                  </div>

                  {/* Stats */}
                  <div className="text-sm text-gray-500 mb-2">
                    {chatbot._count?.conversations ?? 0} conversations
                  </div>

                  {/* Action Buttons */}
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-gray-100">
                    <Link href={`/dashboard/chatbots/${chatbot.id}`}>
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full"
                      >
                        <Settings className="mr-1 h-3.5 w-3.5" />
                        Settings
                      </Button>
                    </Link>
                    <Link href={`/dashboard/chatbots/${chatbot.id}/tickets`}>
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full"
                      >
                        <Eye className="mr-1 h-3.5 w-3.5" />
                        Tickets
                      </Button>
                    </Link>
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full"
                      onClick={() => handlePreview(chatbot)}
                    >
                      <Eye className="mr-1 h-3.5 w-3.5" />
                      Preview
                    </Button>
                  </div>
                </div>
              ))}

              {/* Add New Chatbot Card */}
              <DialogTrigger asChild>
                <div className="rounded-lg border-2 border-dashed border-gray-300 bg-gray-50 p-5 flex flex-col items-center justify-center transition-all hover:border-primary hover:bg-primary/5 cursor-pointer">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary mb-3">
                    <Plus className="h-6 w-6" />
                  </div>
                  <p className="font-medium text-gray-900">New chatbot</p>
                  <p className="text-xs text-gray-500 mt-1">Create a new chatbot</p>
                </div>
              </DialogTrigger>
            </div>
          )}
        </div>
        </Dialog>

        {previewChatbot && previewSettings && (
          <div className="fixed bottom-4 right-4 z-50 hidden h-[500px] w-[320px] overflow-hidden rounded-md border-2 border-gray-300 bg-gray-100 shadow-2xl md:block md:h-[550px] md:w-[350px] lg:bottom-6 lg:right-6 lg:h-[600px] lg:w-[400px]">
            <div className="absolute left-2 top-2 z-10 flex w-[calc(100%-16px)] items-center justify-between gap-2 rounded-md bg-white/90 px-2 py-1 text-xs font-semibold shadow-md backdrop-blur-sm sm:px-3 sm:py-1.5">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <Eye className="h-3 w-3" />
                <span className="text-[10px] sm:text-xs">Live Preview</span>
              </div>
              <button
                onClick={() => {
                  setPreviewChatbot(null);
                  setPreviewSettings(null);
                }}
                className="rounded-md p-0.5 transition-colors hover:bg-gray-200 sm:p-1"
                aria-label="Close preview"
              >
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
            <iframe
              key={previewChatbot}
              id="widget-preview-iframe"
              src={`/widget-preview?chatbotId=${previewChatbot}&settings=${encodeURIComponent(JSON.stringify(previewSettings))}`}
              className="h-full w-full border-0"
              style={{ pointerEvents: "auto" }}
              title="Widget Preview"
            />
          </div>
        )}
      </DashboardLayout>
    </PremiumProtection>
  );
}