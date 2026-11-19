"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import DashboardLayout from "@/components/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { FormError } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  EmptyState,
  Field,
  LoadingRows,
  Panel,
  SearchField,
  Segmented,
  StatusBadge,
  Toolbar,
  formatDate,
  formatNumber,
} from "@/components/console/page";
import { PremiumProtection } from "@/components/route-protection";
import {
  CHATBOT_NAME_MAX_LENGTH,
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
      const res = await fetch("/api/chatbots");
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

      const { data, error: apiError } = await requestJson<{
        limitInfo?: typeof limitInfo;
      }>(
        "/api/chatbots",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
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
      const res = await fetch(`/api/chatbots/${chatbot.id}`);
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
        title="Chatbots"
        description="Each chatbot has its own knowledge, welcome message, and install code."
        actions={<Button onClick={() => setOpen(true)}>New chatbot</Button>}
      >
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>New chatbot</DialogTitle>
              <DialogDescription>You can change everything later in its settings.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <Field label="Name" htmlFor="name">
                <Input
                  id="name"
                  placeholder="Customer support"
                  value={newChatbotName}
                  onChange={(e) => setNewChatbotName(e.target.value)}
                  required
                  maxLength={CHATBOT_NAME_MAX_LENGTH}
                />
              </Field>
              <Field label="Website" htmlFor="website" hint="Optional. The domain where the widget will run.">
                <Input
                  id="website"
                  type="text"
                  inputMode="url"
                  autoComplete="off"
                  placeholder="example.com"
                  value={newChatbotWebsite}
                  onChange={(e) => setNewChatbotWebsite(e.target.value)}
                />
              </Field>

              {error && (
                <FormError>
                  {error}
                  {limitInfo ? (
                    <span className="mt-1 block font-normal">
                      Using {limitInfo.currentCount} of{" "}
                      {limitInfo.maxAllowed === -1 ? "unlimited" : limitInfo.maxAllowed} on the {limitInfo.plan} plan.{" "}
                      <Link href="/dashboard/settings" className="underline">
                        Upgrade
                      </Link>
                    </span>
                  ) : null}
                </FormError>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={creating}>
                  {creating ? "Creating…" : "Create chatbot"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        <Toolbar>
          <SearchField value={searchQuery} onChange={setSearchQuery} placeholder="Search chatbots" />
          <Segmented
            label="Status"
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: "all", label: "All", count: chatbots.length },
              { value: "active", label: "Active", count: chatbots.filter((c) => c.isActive).length },
              { value: "inactive", label: "Paused", count: chatbots.filter((c) => !c.isActive).length },
            ]}
          />
        </Toolbar>

        <Panel flush>
          {loading ? (
            <LoadingRows rows={3} />
          ) : filteredChatbots.length === 0 ? (
            <EmptyState
              title={chatbots.length === 0 ? "No chatbots yet" : "No chatbots match"}
              description={
                chatbots.length === 0
                  ? "Create a chatbot, add your content and install it on your site."
                  : "Try a different search or filter."
              }
              action={
                chatbots.length === 0 ? (
                  <Button onClick={() => setOpen(true)}>New chatbot</Button>
                ) : (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSearchQuery("");
                      setStatusFilter("all");
                    }}
                  >
                    Clear filters
                  </Button>
                )
              }
            />
          ) : (
            <Table>
              <THead>
                <tr>
                  <TH>Chatbot</TH>
                  <TH>Status</TH>
                  <TH className="hidden text-right lg:table-cell">Conversations</TH>
                  <TH className="hidden xl:table-cell">Created</TH>
                  <TH className="text-right">
                    <span className="sr-only">Actions</span>
                  </TH>
                </tr>
              </THead>
              <TBody>
                {filteredChatbots.map((chatbot) => (
                  <TR key={chatbot.id}>
                    <TD>
                      <Link href={`/dashboard/chatbots/${chatbot.id}`} className="group flex items-center gap-3">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-muted text-sm font-semibold text-muted-foreground">
                          {chatbot.name.trim().charAt(0).toUpperCase()}
                        </span>
                        <span className="min-w-0 max-w-[14rem] sm:max-w-xs">
                          <span className="block truncate font-medium group-hover:text-blue-700">{chatbot.name}</span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {websiteHost(chatbot.websiteUrl)}
                          </span>
                        </span>
                      </Link>
                    </TD>
                    <TD>
                      <StatusBadge status={chatbot.isActive ? "ACTIVE" : "PAUSED"} />
                    </TD>
                    <TD className="hidden text-right tabular-nums lg:table-cell">
                      {formatNumber(chatbot._count?.conversations ?? 0)}
                    </TD>
                    <TD className="hidden whitespace-nowrap text-muted-foreground xl:table-cell">{formatDate(chatbot.createdAt)}</TD>
                    <TD>
                      <div className="flex flex-wrap justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => handlePreview(chatbot)} className="text-muted-foreground">
                          Preview
                        </Button>
                        <Button asChild variant="ghost" size="sm" className="text-muted-foreground">
                          <Link href={`/dashboard/training/${chatbot.id}`}>Knowledge</Link>
                        </Button>
                        <Button asChild variant="outline" size="sm">
                          <Link href={`/dashboard/chatbots/${chatbot.id}`}>Settings</Link>
                        </Button>
                      </div>
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </Panel>

        {previewChatbot && previewSettings && (
          <div className="fixed bottom-4 right-4 z-50 flex h-[560px] w-[360px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-lg border border-border bg-white shadow-xl">
            <div className="flex h-11 shrink-0 items-center justify-between border-b border-border px-4">
              <p className="text-sm font-medium">Preview</p>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => {
                  setPreviewChatbot(null);
                  setPreviewSettings(null);
                }}
                aria-label="Close preview"
              >
                <X />
              </Button>
            </div>
            <iframe
              key={previewChatbot}
              id="widget-preview-iframe"
              src={`/widget-preview?chatbotId=${previewChatbot}&settings=${encodeURIComponent(JSON.stringify(previewSettings))}`}
              className="h-full w-full flex-1 border-0 bg-muted/30"
              title="Widget preview"
            />
          </div>
        )}
      </DashboardLayout>
    </PremiumProtection>
  );
}
