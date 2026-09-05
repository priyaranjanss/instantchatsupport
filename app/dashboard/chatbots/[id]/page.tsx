"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import DashboardLayout from "@/components/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Save, Globe, Sparkles, Cpu, Settings2, Trash2, AlertCircle } from "lucide-react";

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
    if (!hasChanges()) {
      return;
    }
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
      if (!res.ok) {
        throw new Error("Failed to save chatbot settings");
      }
      setInitialChatbot({ ...chatbot });
      alert("Settings saved!");
    } catch (error) {
      console.error("Save error:", error);
      alert("Save failed!");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center py-20">
          <div className="text-center space-y-3">
            <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-muted-foreground">Loading...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (!chatbot && !loading) {
    return null;
  }

  return (
    <DashboardLayout
      title={
        <span className="inline-flex items-center rounded-md border-transparent bg-green-100 px-2.5 py-0.5 text-xs font-medium uppercase tracking-wide text-green-700">
          {chatbot?.name || "Chatbot"}
        </span>
      }
      description="Manage and customize your chatbot settings"
    >
      <div className="space-y-5">
        <div className="grid gap-6 lg:grid-cols-2">
          {/* General Settings */}
          <section>
            <Card className="h-full transition-shadow hover:shadow-md">
              <CardHeader className="border-b border-gray-100">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-blue/10 text-brand-blue">
                    <Settings2 className="h-5 w-5" />
                  </div>
                  <div>
                    <CardTitle>General Settings</CardTitle>
                    <CardDescription>Configure your chatbot&apos;s basic settings</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-5 pt-5">
                <div className="space-y-2">
                  <Label htmlFor="name">Chatbot Name</Label>
                  <Input
                    id="name"
                    value={chatbot.name}
                    onChange={(e) => setChatbot({ ...chatbot, name: e.target.value })}
                    className="h-10"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="welcome">Welcome Message</Label>
                  <Input
                    id="welcome"
                    value={chatbot.welcomeMessage}
                    onChange={(e) => setChatbot({ ...chatbot, welcomeMessage: e.target.value })}
                    className="h-10"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="websiteUrl">Website URL</Label>
                  <div className="relative">
                    <Globe className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <Input
                      id="websiteUrl"
                      type="url"
                      placeholder="https://example.com"
                      value={chatbot.websiteUrl || ""}
                      onChange={(e) =>
                        setChatbot({ ...chatbot, websiteUrl: e.target.value.trim() || null })
                      }
                      className="h-10 pl-9"
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Determines which domain can access the widget. Used for CORS control.
                  </p>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-gray-100 bg-gray-50/60 p-3">
                  <div className="space-y-0.5">
                    <Label htmlFor="active" className="cursor-pointer font-medium">Chatbot Active</Label>
                    <p className="text-xs text-muted-foreground">Allow visitors to chat with this bot</p>
                  </div>
                  <Switch
                    id="active"
                    checked={chatbot.isActive}
                    onCheckedChange={(checked) => setChatbot({ ...chatbot, isActive: checked })}
                  />
                </div>
              </CardContent>
              <CardFooter className="justify-end border-t border-gray-100 pt-4">
                <Button onClick={handleSave} disabled={saving || !hasChanges()}>
                  <Save className="mr-2 h-4 w-4" />
                  {saving ? "Saving..." : "Save General Settings"}
                </Button>
              </CardFooter>
              <div className="p-4 mt-4">
                <div className="rounded-lg border border-red-200 bg-red-50/30 p-4">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-100/20 text-red-600">
                      <Trash2 className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-red-900 font-semibold text-lg">Danger Zone</h3>
                      <p className="text-sm text-muted-foreground">Permanently delete this chatbot and all its data</p>
                    </div>
                  </div>
                  <div className="border-t border-red-200 mb-4"></div>
                  <p className="text-sm text-muted-foreground mb-4">
                    Once you delete this chatbot, there is no going back. This will permanently delete
                    the chatbot, all conversations, knowledge base entries, and settings.
                  </p>
                  <div className="flex justify-end">
                    <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                      <DialogTrigger asChild>
                        <Button
                          variant="destructive"
                          disabled={deleting}
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          {deleting ? "Deleting..." : "Delete Chatbot"}
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-md">
                        <DialogHeader>
                          <AlertCircle className="h-5 w-5 text-destructive mb-2" />
                          <DialogTitle>Delete Chatbot</DialogTitle>
                          <DialogDescription>
                            Are you sure you want to delete this chatbot? This action cannot be
                            undone and will permanently remove all conversations and settings.
                          </DialogDescription>
                        </DialogHeader>
                        <div className="mt-4 flex justify-end gap-3">
                          <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
                            Cancel
                          </Button>
                          <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
                            {deleting ? "Deleting..." : "Delete"}
                          </Button>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </div>
                </div>
              </div>
            </Card>
          </section>

          {/* AI Settings */}
          <section>
            <Card className="h-full transition-shadow hover:shadow-md">
              <CardHeader className="border-b border-gray-100">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-violet/10 text-brand-violet">
                    <Cpu className="h-5 w-5" />
                  </div>
                  <div>
                    <CardTitle>AI Settings</CardTitle>
                    <CardDescription>Configure artificial intelligence behavior</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-5 pt-5">
                <div className="flex items-center justify-between rounded-lg border border-gray-100 bg-gray-50/60 p-3">
                  <div className="space-y-0.5">
                    <Label htmlFor="aiEnabled" className="cursor-pointer font-medium">AI Enabled</Label>
                    <p className="text-xs text-muted-foreground">Let the model generate responses</p>
                  </div>
                  <Switch
                    id="aiEnabled"
                    checked={chatbot.aiEnabled}
                    onCheckedChange={(checked) => setChatbot({ ...chatbot, aiEnabled: checked })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="model">AI Model</Label>
                  <div className="relative">
                    <Sparkles className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-violet" />
                    <select
                      id="model"
                      value={chatbot.aiModel}
                      onChange={(e) =>
                        setChatbot({ ...chatbot, aiModel: e.target.value })
                      }
                      className="w-full h-11 pl-9 pr-3 rounded-lg border border-input bg-background focus:outline-none focus:ring-2 focus:ring-brand-violet/30"
                    >
                      {AI_MODELS.map((m) => (
                        <option key={m.value} value={m.value}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="space-y-3">
                  <Label>Response Style</Label>
                  <div className="grid grid-cols-1 gap-3">
                    {RESPONSE_STYLES.map((style) => {
                      const active = chatbot.responseStyle === style.key;
                      return (
                        <div
                          key={style.key}
                          className={`cursor-pointer rounded-lg border p-3.5 transition-all ${
                            active
                              ? "border-brand-violet/50 bg-brand-violet/5 ring-2 ring-brand-violet/20"
                              : "border-gray-200 hover:border-brand-violet/30 hover:bg-brand-violet/[0.03]"
                          }`}
                          onClick={() => setChatbot({ ...chatbot, responseStyle: style.key })}
                        >
                          <div className="flex items-center gap-2.5">
                            <span className={`text-sm font-medium ${active ? "text-brand-violet-dark" : "text-gray-800"}`}>
                              {style.title}
                            </span>
                            {active && (
                              <span className="ml-auto rounded-full bg-brand-violet/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand-violet">
                                Selected
                              </span>
                            )}
                          </div>
                          <p className="mt-1.5 text-xs text-muted-foreground leading-relaxed">{style.desc}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="instructions">AI Instructions</Label>
                  <textarea
                    id="instructions"
                    value={chatbot.aiInstructions}
                   onChange={(e) =>
                      setChatbot({ ...chatbot, aiInstructions: e.target.value })
                    }
                    className="w-full min-h-[90px] px-3 py-2.5 rounded-lg border border-input bg-background focus:outline-none focus:ring-2 focus:ring-brand-violet/30"
                    placeholder="Describe how the AI should behave..."
                  />
                </div>
              </CardContent>
              <CardFooter className="justify-end border-t border-gray-100 pt-4">
                <Button onClick={handleSave} disabled={saving || !hasChanges()}>
                  <Save className="mr-2 h-4 w-4" />
                  {saving ? "Saving..." : "Save AI Settings"}
                </Button>
              </CardFooter>
            </Card>
          </section>
        </div>
      </div>
    </DashboardLayout>
  );
}
