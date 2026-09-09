"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import DashboardLayout from "@/components/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Save,
  Globe,
  Sparkles,
  Cpu,
  Settings2,
  Trash2,
  AlertCircle,
  Bot,
  Ticket,
  GraduationCap,
  CheckCircle2,
} from "lucide-react";
import { PremiumProtection } from "@/components/route-protection";
import { DEFAULT_CHATBOT_PRIMARY_COLOR } from "@/lib/chatbot-defaults";
import { LoadingSpinner } from "@/components/ui/loading-spinner";

const AI_MODELS = [
  { value: "openai/gpt-oss-120b", label: "GPT-OSS 120B (Groq)" },
  { value: "openai/gpt-oss-20b", label: "GPT-OSS 20B (Groq)" },
  { value: "qwen/qwen3.6-27b", label: "Qwen 3.6 27B (Groq)" },
];

const RESPONSE_STYLES = [
  {
    key: "strict",
    title: "Strict",
    desc: "Uses ONLY the knowledge base. Says \"I don't know\" if no info is found.",
  },
  {
    key: "balanced",
    title: "Balanced",
    desc: "Prioritizes knowledge base but can chat about general topics. (Recommended)",
  },
  {
    key: "creative",
    title: "Creative",
    desc: "Uses knowledge flexibly, adds commentary, and chats creatively.",
  },
] as const;

export default function ChatbotSettingsPage() {
  const params = useParams();
  const router = useRouter();
  const chatbotId = params.id as string;

  const [chatbot, setChatbot] = useState<any>(null);
  const [initialChatbot, setInitialChatbot] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const hasChanges = () => {
    return JSON.stringify(chatbot) !== JSON.stringify(initialChatbot);
  };

  useEffect(() => {
    fetchChatbot();
  }, []);

  const fetchChatbot = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`/api/chatbots/${chatbotId}`, {
        method: "GET",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        if (res.status === 403 || res.status === 404) {
          router.push("/dashboard/chatbots");
          return;
        }
        throw new Error("Failed to fetch chatbot");
      }

      const data = await res.json();
      setChatbot({
        ...data,
        responseStyle: data.responseStyle || "balanced",
      });
      setInitialChatbot({
        ...data,
        responseStyle: data.responseStyle || "balanced",
      });
    } catch (error) {
      console.error("Chatbot fetch error:", error);
      router.push("/dashboard/chatbots");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!hasChanges()) return;
    setSaving(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`/api/chatbots/${chatbotId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(chatbot),
      });
      if (!res.ok) throw new Error("Failed to save chatbot settings");
      setInitialChatbot({ ...chatbot });
      alert("Settings saved successfully!");
    } catch (error) {
      console.error("Save error:", error);
      alert("Failed to save settings!");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const token = localStorage.getItem("token");
      await fetch(`/api/chatbots/${chatbotId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      router.push("/dashboard/chatbots");
    } catch (error) {
      console.error("Delete chatbot error:", error);
      alert("Failed to delete chatbot");
    } finally {
      setDeleting(false);
      setDeleteDialogOpen(false);
    }
  };

  if (loading) {
    return (
      <PremiumProtection>
        <DashboardLayout title="Chatbot Settings" description="Loading settings...">
          <LoadingSpinner icon={Bot} label="Loading Chatbot Settings..." />
        </DashboardLayout>
      </PremiumProtection>
    );
  }

  if (!chatbot && !loading) return null;

  const botColor = chatbot?.primaryColor || DEFAULT_CHATBOT_PRIMARY_COLOR;

  return (
    <PremiumProtection>
      <DashboardLayout
        title={`Chatbot Settings: ${chatbot?.name || ""}`}
        description="Configure chatbot identity, behavior, AI model parameters, and access controls"
      >
        <div className="space-y-4">
          {/* Top Executive Header Card */}
          <div className="p-5 rounded-2xl border border-border/80 bg-card shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <div
                className="h-12 w-12 rounded-xl flex items-center justify-center text-white font-bold shrink-0 shadow-xs border border-white/10"
                style={{ backgroundColor: botColor }}
              >
                <Bot className="h-6 w-6" />
              </div>

              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h2 className="text-base font-extrabold text-foreground truncate">
                    {chatbot?.name || "Chatbot Settings"}
                  </h2>
                  <Badge
                    variant="outline"
                    className={`font-bold text-[10px] px-2.5 py-0.5 rounded-md flex items-center gap-1 ${
                      chatbot?.isActive
                        ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/30"
                        : "bg-muted text-muted-foreground border-border"
                    }`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${chatbot?.isActive ? "bg-emerald-500 animate-pulse" : "bg-muted-foreground"}`} />
                    {chatbot?.isActive ? "ACTIVE BOT" : "INACTIVE"}
                  </Badge>
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground truncate">
                  <span className="font-semibold text-foreground/80">AI Model: {chatbot?.aiModel || "GPT-OSS"}</span>
                  <span>•</span>
                  <span className="truncate text-muted-foreground">
                    {chatbot?.websiteUrl || "Global Domain"}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-border/60">
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push(`/dashboard/training/${chatbotId}`)}
                className="h-9 px-3.5 text-xs font-bold border-border hover:bg-muted gap-1.5"
              >
                <GraduationCap className="h-3.5 w-3.5 text-primary" />
                Knowledge Base
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push(`/dashboard/chatbots/${chatbotId}/tickets`)}
                className="h-9 px-3.5 text-xs font-bold border-border hover:bg-muted gap-1.5"
              >
                <Ticket className="h-3.5 w-3.5 text-primary" />
                Support Tickets
              </Button>
            </div>
          </div>

          {/* Main 2-Column Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* CARD 1: GENERAL CONFIGURATION */}
            <div className="rounded-xl border border-border bg-card p-5 shadow-2xs flex flex-col justify-between space-y-5">
              <div className="space-y-4">
                <div className="flex items-center gap-3 pb-4 border-b border-border">
                  <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20">
                    <Settings2 className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-base text-foreground">General Configuration</h3>
                    <p className="text-xs text-muted-foreground">Bot identity, welcome message, and domain access</p>
                  </div>
                </div>

                <div className="space-y-4 text-xs">
                  <div>
                    <Label htmlFor="name" className="text-xs font-bold text-foreground mb-1 block">Chatbot Name</Label>
                    <Input
                      id="name"
                      value={chatbot.name}
                      onChange={(e) => setChatbot({ ...chatbot, name: e.target.value })}
                      className="h-9 text-xs"
                    />
                  </div>

                  <div>
                    <Label htmlFor="welcome" className="text-xs font-bold text-foreground mb-1 block">Welcome Greeting Message</Label>
                    <Input
                      id="welcome"
                      value={chatbot.welcomeMessage || ""}
                      onChange={(e) => setChatbot({ ...chatbot, welcomeMessage: e.target.value })}
                      className="h-9 text-xs"
                    />
                  </div>

                  <div>
                    <Label htmlFor="websiteUrl" className="text-xs font-bold text-foreground mb-1 block">Website Domain URL</Label>
                    <div className="relative">
                      <Globe className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                      <Input
                        id="websiteUrl"
                        type="url"
                        placeholder="https://example.com"
                        value={chatbot.websiteUrl || ""}
                        onChange={(e) =>
                          setChatbot({ ...chatbot, websiteUrl: e.target.value.trim() || null })
                        }
                        className="h-9 pl-9 text-xs"
                      />
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-1">
                      Determines which website domain is authorized to load this widget.
                    </p>
                  </div>

                  <div className="flex items-center justify-between p-3.5 rounded-xl border border-border bg-muted/40">
                    <div className="space-y-0.5">
                      <Label htmlFor="active" className="cursor-pointer text-xs font-bold text-foreground">Active Chatbot Status</Label>
                      <p className="text-[11px] text-muted-foreground">Enable visitors to chat with this bot on your website</p>
                    </div>
                    <Switch
                      id="active"
                      checked={chatbot.isActive}
                      onCheckedChange={(checked) => setChatbot({ ...chatbot, isActive: checked })}
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-border flex justify-end">
                <Button onClick={handleSave} disabled={saving || !hasChanges()} className="bg-primary hover:bg-primary/90 text-xs font-bold h-9 px-4">
                  <Save className="mr-1.5 h-3.5 w-3.5" />
                  {saving ? "Saving..." : "Save General Settings"}
                </Button>
              </div>
            </div>

            {/* CARD 2: AI ENGINE CONFIGURATION */}
            <div className="rounded-xl border border-border bg-card p-5 shadow-2xs flex flex-col justify-between space-y-5">
              <div className="space-y-4">
                <div className="flex items-center gap-3 pb-4 border-b border-border">
                  <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20">
                    <Cpu className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-base text-foreground">AI Engine Configuration</h3>
                    <p className="text-xs text-muted-foreground">AI response model, instructions, and reply behavior</p>
                  </div>
                </div>

                <div className="space-y-4 text-xs">
                  <div className="flex items-center justify-between p-3.5 rounded-xl border border-border bg-muted/40">
                    <div className="space-y-0.5">
                      <Label htmlFor="aiEnabled" className="cursor-pointer text-xs font-bold text-foreground">AI Generation Enabled</Label>
                      <p className="text-[11px] text-muted-foreground">Allow AI model to generate intelligent responses</p>
                    </div>
                    <Switch
                      id="aiEnabled"
                      checked={chatbot.aiEnabled}
                      onCheckedChange={(checked) => setChatbot({ ...chatbot, aiEnabled: checked })}
                    />
                  </div>

                  <div>
                    <Label htmlFor="model" className="text-xs font-bold text-foreground mb-1 block">AI Model Provider</Label>
                    <div className="relative">
                      <Sparkles className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-primary" />
                      <select
                        id="model"
                        value={chatbot.aiModel}
                        onChange={(e) => setChatbot({ ...chatbot, aiModel: e.target.value })}
                        className="w-full h-9 pl-9 pr-3 rounded-md border border-border bg-background text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-primary"
                      >
                        {AI_MODELS.map((m) => (
                          <option key={m.value} value={m.value}>
                            {m.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-xs font-bold text-foreground block">Response Behavior Style</Label>
                    <div className="grid grid-cols-1 gap-2.5">
                      {RESPONSE_STYLES.map((style) => {
                        const active = chatbot.responseStyle === style.key;
                        return (
                          <div
                            key={style.key}
                            className={`cursor-pointer rounded-xl border p-3 transition-all ${
                              active
                                ? "border-primary bg-primary/5 ring-1 ring-primary/20"
                                : "border-border hover:border-primary/30 hover:bg-muted/30"
                            }`}
                            onClick={() => setChatbot({ ...chatbot, responseStyle: style.key })}
                          >
                            <div className="flex items-center justify-between">
                              <span className={`text-xs font-bold ${active ? "text-primary" : "text-foreground"}`}>
                                {style.title}
                              </span>
                              {active && (
                                <Badge variant="outline" className="text-[10px] font-bold bg-primary text-primary-foreground border-primary px-2 py-0.5">
                                  Selected
                                </Badge>
                              )}
                            </div>
                            <p className="text-[11px] text-muted-foreground leading-relaxed mt-0.5">{style.desc}</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="instructions" className="text-xs font-bold text-foreground mb-1 block">AI System Instructions</Label>
                    <textarea
                      id="instructions"
                      rows={3}
                      value={chatbot.aiInstructions || ""}
                      onChange={(e) => setChatbot({ ...chatbot, aiInstructions: e.target.value })}
                      className="w-full p-3 rounded-md border border-border bg-background text-xs focus:outline-none focus:ring-1 focus:ring-primary font-mono leading-relaxed"
                      placeholder="Describe tone, guidelines, and custom system rules for your AI..."
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-border flex justify-end">
                <Button onClick={handleSave} disabled={saving || !hasChanges()} className="bg-primary hover:bg-primary/90 text-xs font-bold h-9 px-4">
                  <Save className="mr-1.5 h-3.5 w-3.5" />
                  {saving ? "Saving..." : "Save AI Settings"}
                </Button>
              </div>
            </div>
          </div>

          {/* Danger Zone */}
          <div className="p-5 rounded-2xl border border-rose-500/20 bg-rose-500/5 shadow-2xs space-y-3">
            <div className="flex items-start gap-3">
              <div className="h-9 w-9 rounded-xl bg-rose-500/10 text-rose-600 font-bold flex items-center justify-center shrink-0 border border-rose-500/20">
                <Trash2 className="h-4 w-4" />
              </div>
              <div>
                <h4 className="font-bold text-xs text-rose-600 uppercase tracking-wider">Permanent Danger Zone</h4>
                <p className="text-xs text-muted-foreground leading-relaxed mt-0.5">
                  Permanently delete this chatbot along with all its logged conversations, knowledge base entries, and tickets. This action cannot be undone.
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="destructive" size="sm" disabled={deleting} className="text-xs font-bold h-8 bg-rose-600 hover:bg-rose-700">
                    <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                    {deleting ? "Deleting..." : "Delete Chatbot"}
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-md">
                  <DialogHeader>
                    <AlertCircle className="h-6 w-6 text-rose-600 mb-2" />
                    <DialogTitle className="text-base font-bold">Delete Chatbot</DialogTitle>
                    <DialogDescription className="text-xs leading-relaxed">
                      Are you sure you want to delete <strong className="text-foreground">{chatbot.name}</strong>? All associated chat history, training documents, and integrations will be erased permanently.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="mt-4 flex justify-end gap-2">
                    <Button variant="outline" size="sm" onClick={() => setDeleteDialogOpen(false)} className="text-xs font-semibold">
                      Cancel
                    </Button>
                    <Button variant="destructive" size="sm" onClick={handleDelete} disabled={deleting} className="text-xs font-bold bg-rose-600">
                      {deleting ? "Deleting..." : "Confirm Delete"}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </div>
      </DashboardLayout>
    </PremiumProtection>
  );
}
