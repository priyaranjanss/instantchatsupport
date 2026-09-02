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
import { Plus, Bot, Settings, Trash2, Eye, Ticket, AlertCircle, Info } from "lucide-react";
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

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this chatbot?")) return;

    try {
      const token = localStorage.getItem("token");
      await fetch(`/api/chatbots/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      fetchChatbots();
    } catch (error) {
      console.error("Delete chatbot error:", error);
    }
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

  return (
    <PremiumProtection>
      <DashboardLayout
        title="My Chatbots"
        description="Manage and customize your chatbots"
      >
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-sm font-semibold tracking-tight">
                All Chatbots ({chatbots.length})
              </h2>
            <Dialog
              open={open}
              onOpenChange={(isOpen) => {
                setOpen(isOpen);
                if (isOpen) {
                  setNewChatbotName("");
                  setNewChatbotWebsite("");
                  setError(null);
                  setLimitInfo(null);
                }
              }}
            >
              <DialogTrigger asChild>
                <Button className="font-semibold text-xs sm:text-sm">
                  <Plus className="mr-1 sm:mr-2 h-4 w-4" />
                  <span className="hidden sm:inline">New Chatbot</span>
                  <span className="sm:hidden">New</span>
                </Button>
              </DialogTrigger>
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
            </Dialog>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="space-y-3 text-center">
                <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
                <p className="text-sm text-muted-foreground">Loading...</p>
              </div>
            </div>
          ) : (
            <>
              {/* Desktop table */}
              <div className="hidden lg:block">
                <div className="grid grid-cols-7 border-b">
                  {[
                    "Icon",
                    "Name",
                    "Website",
                    "Status",
                    "Conversations",
                    "Created",
                    "Actions",
                  ].map((label) => (
                    <div
                      key={label}
                      className="min-w-0 p-3 text-left text-sm font-semibold text-muted-foreground"
                    >
                      {label}
                    </div>
                  ))}
                </div>

                {chatbots.length === 0 ? (
                  <div className="py-12 text-center text-muted-foreground">
                    No chatbots found
                  </div>
                ) : (
                  chatbots.map((chatbot) => (
                    <div
                      key={chatbot.id}
                      className="grid grid-cols-7 items-center border-b transition-colors hover:bg-muted/50"
                    >
                      <div className="min-w-0 p-3">
                        <div
                          className="flex h-8 w-8 items-center justify-center rounded-full text-white"
                          style={{
                            backgroundColor:
                              chatbot.primaryColor ||
                              DEFAULT_CHATBOT_PRIMARY_COLOR,
                          }}
                        >
                          <Bot className="h-4 w-4" />
                        </div>
                      </div>
                      <div className="min-w-0 p-3">
                        <p className="truncate text-sm font-semibold">
                          {chatbot.name}
                        </p>
                      </div>
                      <div className="min-w-0 p-3">
                        <span className="block truncate text-sm text-muted-foreground">
                          {websiteHost(chatbot.websiteUrl)}
                        </span>
                      </div>
                      <div className="min-w-0 p-3">
                        <Badge
                          variant="outline"
                          className={
                            chatbot.isActive
                              ? "border-transparent bg-green-200 text-green-800 font-medium"
                              : ""
                          }
                        >
                          {chatbot.isActive ? "ACTIVE" : "INACTIVE"}
                        </Badge>
                      </div>
                      <div className="min-w-0 p-3">
                        <span className="text-sm font-semibold">
                          {chatbot._count?.conversations ?? 0}
                        </span>
                      </div>
                      <div className="min-w-0 p-3">
                        <span className="text-sm font-semibold">
                          {chatbot.createdAt
                            ? new Date(chatbot.createdAt).toLocaleDateString()
                            : "—"}
                        </span>
                      </div>
                      <div className="min-w-0 p-3">
                        <div className="flex items-center gap-1">
                          <Link href={`/dashboard/chatbots/${chatbot.id}`}>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 hover:bg-gray-200/80 hover:text-foreground"
                              title="Settings"
                            >
                              <Settings className="h-4 w-4" />
                            </Button>
                          </Link>
                          <Link href={`/dashboard/chatbots/${chatbot.id}/tickets`}>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 hover:bg-gray-200/80 hover:text-foreground"
                              title="Support Tickets"
                            >
                              <Ticket className="h-4 w-4" />
                            </Button>
                          </Link>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 hover:bg-gray-200/80 hover:text-foreground"
                            onClick={() => handlePreview(chatbot)}
                            title="Preview"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-red-600 hover:bg-red-50 hover:text-red-700"
                            onClick={() => handleDelete(chatbot.id)}
                            title="Delete"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Mobile list */}
              <div className="divide-y divide-gray-200 border-t border-gray-200 lg:hidden">
                {chatbots.length === 0 ? (
                  <div className="py-12 text-center text-muted-foreground">
                    No chatbots found
                  </div>
                ) : (
                  chatbots.map((chatbot) => (
                    <div key={chatbot.id} className="space-y-3 py-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex shrink-0">
                          <div
                            className="flex h-10 w-10 items-center justify-center rounded-full text-white shadow-sm ring-1 ring-black/5"
                            style={{
                              backgroundColor:
                                chatbot.primaryColor ||
                                DEFAULT_CHATBOT_PRIMARY_COLOR,
                            }}
                          >
                            <Bot className="h-5 w-5" />
                          </div>
                        </div>
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">
                              {chatbot.name}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              {websiteHost(chatbot.websiteUrl)}
                            </p>
                          </div>
                        </div>
                        <div className="flex shrink-0 gap-1">
                          <Link href={`/dashboard/chatbots/${chatbot.id}`}>
                            <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-gray-200/80 hover:text-foreground">
                              <Settings className="h-4 w-4" />
                            </Button>
                          </Link>
                          <Link href={`/dashboard/chatbots/${chatbot.id}/tickets`}>
                            <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-gray-200/80 hover:text-foreground" aria-label="Support Tickets">
                              <Ticket className="h-4 w-4" />
                            </Button>
                          </Link>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 hover:bg-gray-200/80 hover:text-foreground"
                            onClick={() => handlePreview(chatbot)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-red-600 hover:bg-red-50 hover:text-red-700"
                            onClick={() => handleDelete(chatbot.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Badge
                          variant="outline"
                          className={
                            chatbot.isActive
                              ? "border-transparent bg-green-200 text-green-800 font-medium"
                              : ""
                          }
                        >
                          {chatbot.isActive ? "ACTIVE" : "INACTIVE"}
                        </Badge>
                      </div>
                      <div className="grid grid-cols-2 gap-3 border-t border-gray-100 pt-2 text-xs">
                        <div>
                          <p className="mb-0.5 text-muted-foreground">
                            Conversations
                          </p>
                          <p className="font-semibold">
                            {chatbot._count?.conversations ?? 0}
                          </p>
                        </div>
                        <div>
                          <p className="mb-0.5 text-muted-foreground">Created</p>
                          <p className="font-semibold">
                            {chatbot.createdAt
                              ? new Date(chatbot.createdAt).toLocaleDateString()
                              : "—"}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </div>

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



